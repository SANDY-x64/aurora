# Architecture Guide

## High-Level Layers

Aurora follows a three-layer architecture:

1. **Presentation Layer (`src/modules/`, `src/components/`, `src/context/`)**
   - React 19 + TypeScript components styled with Tailwind CSS v4.
   - Global state managed cleanly by `AuthContext`, `ThemeContext`, and `ToastContext`.
   - `AppRoutes.tsx` enforces `ProtectedRoute` so unauthenticated users are directed to `/auth`.
2. **Service & Transport Layer (`src/services/apiClient.ts`, `src/services/auroraAiService.ts`)**
   - Centralizes HTTP requests, Bearer token injection, and error parsing (`ApiError`).
   - Designed so swapping local Express endpoints for Supabase or another backend only changes service implementations.
3. **API & Persistence Layer (`backend/server.ts`, `backend/db.ts`, `backend/security.ts`, `backend/aiService.ts`)**
   - Express 5 REST API with `multer` disk upload handling (`backend/uploads/`).
   - Embedded SQLite via Node's built-in `node:sqlite` (`DatabaseSync`) using `backend/schemas/schema.sql`.

## Capability-Based Authorization

Instead of creating separate `casual_users`, `creators`, and `freelancers` account tables, Aurora uses a **single `users` table** with capability flags:

- `initial_selection`: Records the user's starting onboarding choice.
- `enabled_modes`: JSON array of unlocked capabilities (`["personal"]`, `["personal", "creator"]`, etc.).
- `active_mode`: Current mode selected by the user (`personal | creator | freelance`).

Backend routes such as `POST /api/videos` and `GET /api/creator/analytics` apply `requireEnabledMode('creator')`, while `POST /api/projects/:id/apply` applies `requireEnabledMode('freelance')`.
