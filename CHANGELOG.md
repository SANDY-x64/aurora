# Changelog

All notable changes to **Aurora** are documented in this file.

## [0.1.0-mvp] - 2026-11-27

### Added
- **Prototype Audit (`docs/PROTOTYPE_AUDIT.md`)**: Audited Version A HTML prototype, documented UX, accessibility, and responsive gaps.
- **Unified Account & Auth (`backend/server.ts`, `src/modules/authentication/`)**:
  - Salted `scrypt` password hashing and HMAC-SHA256 bearer sessions.
  - 4-option onboarding (`casual`, `creator`, `freelancer`, `creator_freelancer`) mapped onto one unified account.
- **Mode Management (`src/modules/profile/`)**:
  - Enable Creator or Freelance modes anytime and switch active mode without losing User ID, followers, following, or saved reels.
- **Aurora Discover (`src/modules/discovery/`)**:
  - Timed intentional sessions (`5`, `15`, `30` min) across 8 categories + Session Completion Screen.
  - Explore search across videos and creators, likes, saves, comments, follows, and content reporting.
- **Aurora Creator (`src/modules/creator/`)**:
  - Multipart video upload (`MP4`/`WebM`/`MOV`, 50 MB max) into `backend/uploads/` + draft/publish lifecycle + engagement analytics.
- **Aurora Work (`src/modules/freelancing/`)**:
  - Dual Freelancer & Client views plus Talent Directory, 7 project categories, applications, status updates, and messaging threads.
- **Aurora AI (`backend/aiService.ts`, `src/modules/assistant/`)**:
  - Modular assistant drawer and server proxy with transparent Local Heuristic Mode fallback.
- **Documentation & Tests**: Complete `docs/` suite including `REVERSE_ENGINEERING_GUIDE.md`, unit tests, and API integration tests.
