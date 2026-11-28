# Reverse Engineering Guide — Aurora

This guide is written for students and engineers inspecting, debugging, or extending **Aurora**. It traces the application from UI components all the way down to SQLite persistence.

---

## 1. Complete Application Architecture

```mermaid
flowchart LR
    UI["React UI Modules (src/modules/*)"] --> CTX["Contexts (AuthContext, ThemeContext, ToastContext)"]
    UI --> API_CLIENT["Frontend Client (src/services/apiClient.ts)"]
    CTX --> API_CLIENT
    API_CLIENT -->|"HTTP /api/* + Bearer Token"| EXPRESS["Express API (backend/server.ts)"]
    EXPRESS --> SEC["Security (backend/security.ts)"]
    EXPRESS --> AI["Aurora AI Service (backend/aiService.ts)"]
    EXPRESS --> DB["Data Access (backend/db.ts)"]
    EXPRESS --> UPLOADS["Local Video Storage (backend/uploads/)"]
    DB --> SQLITE[("SQLite DB (backend/aurora.sqlite)")]
```

---

## 2. Folder-by-Folder Explanation

| Folder | Role |
|---|---|
| `backend/` | Express 5 REST server, `node:sqlite` data layer, security helpers, AI service, SQL schema, seed script, and uploaded video storage. |
| `src/app/` | Top-level `AppProviders` (Router + Contexts) and `AppRoutes` (`ProtectedRoute` + route table). |
| `src/components/` | Reusable UI building blocks (`common/`, `forms/`, `layouts/`, `navigation/`). |
| `src/modules/` | Feature domains: `authentication/`, `discovery/`, `creator/`, `freelancing/`, `profile/`, `assistant/`. |
| `src/services/` | HTTP client (`apiClient.ts`) and AI service wrapper (`auroraAiService.ts`). |
| `src/context/` | Global React state (`AuthContext`, `ThemeContext`, `ToastContext`). |
| `src/types/` & `src/constants/` | Shared TypeScript interfaces and domain constants used by both frontend and backend. |
| `src/utils/` | Pure validation and formatting functions. |
| `tests/` | Vitest unit tests (`tests/unit/`) and full-stack API integration tests (`tests/integration/`). |

---

## 3. Key File-by-File Explanation

- **`backend/schemas/schema.sql`**: Defines all 14 relational tables (`users`, `creator_profiles`, `freelance_profiles`, `portfolio_items`, `videos`, `video_likes`, `saved_videos`, `follows`, `video_comments`, `projects`, `applications`, `work_messages`, `content_reports`, `notifications`).
- **`backend/db.ts`**: Opens SQLite (`DatabaseSync`), executes `schema.sql`, calls `seedDatabaseIfEmpty`, and provides `getFullUserById`, `listVideos`, `getCreatorAnalytics`, and `listProjects`.
- **`backend/security.ts`**: Houses `hashPassword`, `verifyPassword`, `createSessionToken`, `verifySessionToken`, `createRateLimiter`, and sanitizers.
- **`backend/aiService.ts`**: Server-side AI router returning either live external LLM output (when `AURORA_AI_API_KEY` is configured) or transparent `local-heuristic` guidance.
- **`backend/server.ts`**: Wires middleware, `multer` upload storage, and all REST routes. Exports `createApp(db)` for clean integration testing.
- **`src/context/AuthContext.tsx`**: Hydrates `user` from `/api/auth/me` on boot and exposes `login`, `register`, `enableMode`, `switchMode`, and `updateProfile`.
- **`src/modules/discovery/HomeFeedPage.tsx` & `ReelCard.tsx`**: Runs the timed session setup, live timer, manual reel navigation, social interactions, and session completion screen.
- **`src/modules/creator/CreatorStudioPage.tsx`**: Handles capability activation, multipart video uploads vs labeled demo storyboards, draft/publish toggles, and analytics.
- **`src/modules/freelancing/WorkPage.tsx`**: Unifies Freelancer View, Client View, Talent Directory, applications, and direct messages.
- **`src/modules/profile/ProfilePage.tsx`**: Displays unified account metrics and the Mode Management panel.

---

## 4. Core Flows (Mermaid Diagrams)

### A. User Registration & Authentication Flow

```mermaid
sequenceDiagram
    participant U as User (AuthPage)
    participant AC as AuthContext
    participant API as Express (/api/auth/register)
    participant SEC as security.ts
    participant DB as SQLite (users + profiles)

    U->>AC: Submit form + 1 of 4 onboarding roles
    AC->>API: POST /api/auth/register
    API->>SEC: Validate email/username/password + hashPassword(scrypt)
    API->>DB: INSERT users, creator_profiles, freelance_profiles
    API->>SEC: createSessionToken(userId)
    API-->>AC: 201 { token, user }
    AC-->>U: Store token in localStorage, redirect to "/"
```

### B. User Mode-Switching Flow (Same Account)

```mermaid
flowchart TD
    A["User clicks Activate/Switch Mode in ProfilePage"] --> B{"Is mode in user.enabledModes?"}
    B -- No --> C["POST /api/profile/modes/enable"]
    C --> D["Append mode to users.enabled_modes & update active_mode"]
    B -- Yes --> E["POST /api/profile/modes/switch"]
    E --> F["Update users.active_mode (User ID & social graph untouched)"]
    D --> G["Return hydrated UserAccount to AuthContext"]
    F --> G
```

### C. Reel Discovery Session Flow

```mermaid
flowchart LR
    S["Session Setup (Pick Categories + 5/15/30 min)"] --> L["GET /api/videos?categories=..."]
    L --> P["Active Session Feed (Manual Prev/Next + Timer)"]
    P -->|"Like / Save / Comment / Follow"| API["POST /api/videos/:id/..."]
    P -->|"Timer hits 00:00 or End Session"| E["Session Completion Screen"]
    E -->|"Start Another"| S
    E -->|"Exit to Saved"| PR["/profile"]
```

### D. Content Upload & Draft Flow

```mermaid
flowchart TD
    F["CreatorStudioPage Form"] --> V["validateVideoFile() (MP4/WebM/MOV <= 50MB)"]
    V --> FD["Build FormData (title, desc, category, status, optional videoFile)"]
    FD --> POST["POST /api/videos (requireAuth + requireEnabledMode('creator'))"]
    POST --> M{"videoFile attached?"}
    M -- Yes --> DISK["Multer saves to backend/uploads/ · source_type='uploaded'"]
    M -- No --> DEMO["Metadata only · source_type='demo'"]
    DISK --> INS["INSERT INTO videos"]
    DEMO --> INS
```

### E. Freelancing Project & Application Flow

```mermaid
sequenceDiagram
    participant C as Client (WorkPage)
    participant F as Freelancer (WorkPage)
    participant API as Express (/api/projects)
    participant DB as SQLite

    C->>API: POST /api/projects (title, skills, budget)
    API->>DB: INSERT projects (status='open')
    F->>API: POST /api/projects/:id/apply (coverLetter, proposedRate)
    API->>DB: INSERT applications + INSERT notifications
    C->>API: PATCH /api/applications/:id/status (shortlisted/accepted)
    F->>API: POST /api/applications/:id/messages
    C->>API: POST /api/applications/:id/messages
```

---

## 5. Tracing a Feature from UI to Database (Example: Saving a Reel)

1. **UI Trigger:** User clicks **Save** in [src/modules/discovery/ReelCard.tsx](../src/modules/discovery/ReelCard.tsx).
2. **Transport:** `handleToggleSave` calls `apiRequest('/api/videos/${video.id}/save', { method: 'POST' })` in [src/services/apiClient.ts](../src/services/apiClient.ts), attaching the Bearer token.
3. **Route & Auth:** Express route `app.post('/api/videos/:id/save', requireAuth, ...)` in [backend/server.ts](../backend/server.ts) verifies the HMAC token and extracts `req.userId`.
4. **SQL Mutation:** Checks `saved_videos` for `(user_id, video_id)`. Inserts or deletes the row and returns `{ saved: boolean }`.
5. **UI Update:** `ReelCard` updates `isSaved` and `savesCount` via `onUpdated`, and `ProfilePage` later queries `/api/videos?savedOnly=true` to list saved items.

---

## 6. Safely Modifying Existing Features

1. **Always inspect `src/types/index.ts` first** when changing any payload shape.
2. **Update `backend/schemas/schema.sql` and `backend/db.ts`** together if adding columns, and update `tests/integration/api.test.ts` (which tests against `:memory:` SQLite).
3. **Run `npm run typecheck && npm test && npm run build`** after every edit to verify frontend, backend, and tests stay aligned.

---

## 7. Adding a New Module (Step-by-Step)

1. Add domain TypeScript types to `src/types/index.ts`.
2. Add tables/indexes to `backend/schemas/schema.sql` and query helpers in `backend/db.ts`.
3. Add validated REST routes in `backend/server.ts`.
4. Create a new folder `src/modules/<feature-name>/` with your page component(s).
5. Register the route in `src/app/routes/AppRoutes.tsx` and (if top-level) add a nav link in `src/components/layouts/AppShell.tsx`.
6. Write unit/integration tests under `tests/`.
