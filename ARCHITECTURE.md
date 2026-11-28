# Aurora System Architecture

Aurora uses a clean, modular full-stack separation between a React + TypeScript Single-Page Application (`src/`), a REST API server (`backend/server.ts`), and an embedded relational SQLite database (`backend/db.ts` + `backend/schemas/schema.sql`).

## Architectural Principles

1. **Single-Account Capability Model:** Every user has one row in `users` with `initial_selection`, `enabled_modes` (JSON array of `personal | creator | freelance`), and `active_mode`. Activating new capabilities updates `enabled_modes` without migrating or duplicating the account.
2. **Feature-Module Isolation:** Frontend UI is grouped by domain (`authentication`, `discovery`, `creator`, `freelancing`, `profile`, `assistant`) backed by shared primitives (`components/common`, `components/forms`, `components/layouts`) and a centralized `apiClient.ts`.
3. **Server-Side Security & AI Proxy:** Password hashing (`scrypt`), session token signing (HMAC-SHA256), upload validation (`multer`), rate limiting, and AI provider calls live exclusively on the backend so secrets never enter browser bundles.
4. **Honest Demonstration Boundaries:** Seeded reels are flagged `sourceType: 'demo'`, real uploaded videos are flagged `sourceType: 'uploaded'`, unconfigured AI responses carry a `Local Heuristic Mode` disclaimer, and monetization is explicitly disabled.

For sequence diagrams, file-by-file breakdowns, and database ERDs, see:
- [docs/ARCHITECTURE_GUIDE.md](./docs/ARCHITECTURE_GUIDE.md)
- [docs/REVERSE_ENGINEERING_GUIDE.md](./docs/REVERSE_ENGINEERING_GUIDE.md)
- [docs/DATABASE_DESIGN.md](./docs/DATABASE_DESIGN.md)
