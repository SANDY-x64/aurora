/**
 * @file src/utils/validation.ts
 * @description Client-side input validation helpers for auth, uploads, and project forms.
 *
 * 1. What this file does:
 *    Validates user registration inputs, video upload file types/sizes, and freelance form fields
 *    before sending requests to the API.
 * 2. Why this file exists:
 *    Gives immediate accessible feedback to users and prevents invalid payloads.
 * 3. Dependencies: `src/constants/aurora.ts`.
 * 4. Used by: `AuthPage.tsx`, `CreatorStudioPage.tsx`, `WorkPage.tsx`.
 */

import { ALLOWED_VIDEO_MIME_TYPES, MAX_VIDEO_UPLOAD_BYTES } from '../constants/aurora';

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateUsername(username: string): string | null {
  const clean = username.trim();
  if (!clean) return 'Username is required.';
  if (!/^[a-zA-Z0-9_.-]{3,28}$/.test(clean)) {
    return 'Use 3–28 characters: letters, numbers, dot, underscore, or hyphen.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}

export function validateVideoFile(file: File | null): string | null {
  if (!file) return null; // Optional if saving a metadata-only demo draft
  if (!(ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.type)) {
    return 'Unsupported file format. Only MP4, WebM, and MOV videos are allowed.';
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return 'Video exceeds the 50 MB MVP upload limit.';
  }
  return null;
}
