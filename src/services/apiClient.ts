/**
 * @file src/services/apiClient.ts
 * @description Centralized REST API client for communicating with Aurora's Express backend.
 *
 * 1. What this file does:
 *    Wraps `fetch` with base URL resolution, Bearer token injection, JSON/FormData handling,
 *    and consistent error extraction.
 * 2. Why this file exists:
 *    Provides a single point to swap transport (e.g., local Express API -> Supabase SDK)
 *    without modifying UI components.
 * 3. Dependencies: `src/types/index.ts`.
 * 4. Used by: `AuthContext.tsx` and feature modules (`discovery`, `creator`, `freelancing`, `profile`, `assistant`).
 */

const TOKEN_STORAGE_KEY = 'aurora_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function resolveApiUrl(endpoint: string): string {
  const base = import.meta.env.VITE_API_BASE_URL?.trim() || '';
  return `${base}${endpoint}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(resolveApiUrl(endpoint), {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the Aurora API server. Make sure `npm run dev` is running.',
      0
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}
