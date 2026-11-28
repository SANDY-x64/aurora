/**
 * @file backend/security.ts
 * @description Authentication cryptography, HMAC session tokens, input validation, and rate limiting.
 *
 * 1. What this file does:
 *    Provides secure password hashing (`scrypt`), timing-safe verification, signed session tokens,
 *    and an in-memory sliding-window rate limiter for Express routes.
 * 2. Why this file exists:
 *    Enforces security requirements: never store plaintext passwords, validate inputs,
 *    protect session tokens, and mitigate brute-force or spam requests.
 * 3. Main functions:
 *    - hashPassword / verifyPassword
 *    - createSessionToken / verifySessionToken
 *    - createRateLimiter
 *    - sanitizeText / isValidEmail
 * 4. Dependencies: Node built-in `node:crypto` and `express` types.
 * 5. Used by: `backend/server.ts` and `backend/seed/seedData.ts`.
 * 6. How to extend: Swap `createSessionToken`/`verifySessionToken` with `jsonwebtoken` or Supabase JWT verification.
 */

import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const DEV_FALLBACK_SECRET = 'aurora-local-dev-secret-change-in-production';

function getSessionSecret(): string {
  const secret = process.env.AURORA_SESSION_SECRET;
  if (secret && secret.trim().length >= 16) {
    return secret;
  }
  return DEV_FALLBACK_SECRET;
}

/**
 * Hashes a plaintext password using scrypt with a unique 16-byte random salt.
 * Format returned: `<saltHex>:<derivedKeyHex>`
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

/**
 * Compares a plaintext password against a stored `<salt>:<hash>` using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export interface SessionPayload {
  userId: string;
  exp: number;
}

/**
 * Signs a compact base64url token containing the userId and 7-day expiration.
 */
export function createSessionToken(userId: string): string {
  const payload: SessionPayload = {
    userId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies the HMAC signature and expiration of a session token.
 */
export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.userId || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeText(value: unknown, maxLength = 2000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.-]{3,28}$/.test(username);
}

/**
 * In-memory sliding-window rate limiter for Express routes.
 */
export function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}
