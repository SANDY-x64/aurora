# Security & Reliability Notes

## Implemented Safeguards

1. **Password Storage (`backend/security.ts`)**
   - Uses Node's `crypto.scryptSync` with a unique 16-byte cryptographic random salt per user (`<salt>:<derivedKey>`).
   - Verification uses `crypto.timingSafeEqual` to prevent timing side-channel attacks.
2. **Signed Session Tokens**
   - Bearer tokens are signed with HMAC-SHA256 using `AURORA_SESSION_SECRET` (with a 7-day expiration timestamp verified server-side).
   - Never stored in URLs; transmitted via `Authorization: Bearer <token>`.
3. **Capability & Ownership Authorization**
   - `requireAuth` validates tokens and ensures the user still exists.
   - `requireEnabledMode('creator' | 'freelance')` blocks creator/freelance endpoints unless enabled on the user's account.
   - Ownership checks prevent editing/deleting another user's videos, portfolio items, or reviewing another client's project applications.
4. **File Upload Validation**
   - `multer` enforces an explicit MIME allow-list (`video/mp4`, `video/webm`, `video/quicktime`), a 50 MB size ceiling, and randomized filenames (`aurora-<timestamp>-<hex>.<ext>`) to block path traversal.
5. **Input Sanitization & Rate Limiting**
   - All text inputs are trimmed and length-bounded via `sanitizeText`.
   - `createRateLimiter` protects authentication and write endpoints against brute-force bursts.
6. **Secret Hygiene & Honest Boundaries**
   - `AURORA_AI_API_KEY` is read strictly server-side in `backend/aiService.ts` and is never exposed in `VITE_*` client environment variables.
   - Content reporting (`POST /api/reports`) logs copyright, spam, or safety reports into `content_reports`.
   - Monetization and payment endpoints are intentionally omitted/disabled until real ledger & payment gateway integration.
