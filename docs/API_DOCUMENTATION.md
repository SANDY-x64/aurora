# API Documentation

Base URL in development: `http://localhost:4000` (proxied via Vite at `/api/*`).
Authenticated routes require header: `Authorization: Bearer <token>`.

## Authentication & Modes

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Server health status |
| `GET` | `/api/users/demo-accounts` | No | Public metadata for seeded demo accounts |
| `POST` | `/api/auth/register` | No | Register unified account with 1 of 4 onboarding choices |
| `POST` | `/api/auth/login` | No | Authenticate via email/username + password |
| `GET` | `/api/auth/me` | Yes | Fetch current hydrated `UserAccount` |
| `PATCH` | `/api/profile/me` | Yes | Update personal, creator, freelance, or privacy info |
| `POST` | `/api/profile/modes/enable` | Yes | Enable `creator` or `freelance` on existing account |
| `POST` | `/api/profile/modes/switch` | Yes | Switch `activeMode` among enabled modes |
| `POST` | `/api/profile/portfolio` | Yes (`freelance`) | Add a portfolio showcase item |
| `DELETE` | `/api/profile/portfolio/:id` | Yes | Delete user's portfolio item |

## Discovery & Creator Studio

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/videos` | Optional | Filter videos (`category`, `categories`, `search`, `creatorId`, `status`, `savedOnly`) |
| `POST` | `/api/videos` | Yes (`creator`) | Multipart upload (`videoFile`) or metadata draft/storyboard |
| `PATCH` | `/api/videos/:id` | Yes (`creator`) | Edit title/description or publish/unpublish draft |
| `DELETE` | `/api/videos/:id` | Yes (`creator`) | Delete own video |
| `POST` | `/api/videos/:id/view` | No | Increment view count |
| `POST` | `/api/videos/:id/like` | Yes | Toggle like |
| `POST` | `/api/videos/:id/save` | Yes | Toggle saved bookmark |
| `GET` | `/api/videos/:id/comments` | No | List comments on a video |
| `POST` | `/api/videos/:id/comments` | Yes | Post a comment |
| `GET` | `/api/creator/analytics` | Yes (`creator`) | Aggregated views, likes, saves, comments & engagement rate |
| `POST` | `/api/users/:id/follow` | Yes | Toggle follow user/creator |

## Freelancing (`Aurora Work`), Safety & AI

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/projects` | Optional | List/filter freelance projects |
| `POST` | `/api/projects` | Yes | Create a client project listing |
| `PATCH` | `/api/projects/:id/status` | Yes | Update own project status |
| `POST` | `/api/projects/:id/apply` | Yes (`freelance`) | Apply to project |
| `GET` | `/api/applications/mine` | Yes | List current user's submitted applications |
| `GET` | `/api/projects/:id/applications` | Yes | Client reviews applications for own listing |
| `PATCH` | `/api/applications/:id/status` | Yes | Client marks `shortlisted`, `accepted`, or `declined` |
| `GET` / `POST` | `/api/applications/:id/messages` | Yes | Read or send messages in application thread |
| `POST` | `/api/reports` | Yes | Log content moderation report |
| `POST` | `/api/ai/assist` | Optional | Invoke Aurora AI (`local-heuristic` or configured server provider) |
