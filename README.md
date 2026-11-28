# Aurora — Integrated Social Discovery, Creator Studio & Freelancing Ecosystem

Aurora is a modular full-stack MVP uniting short-form intentional content discovery, creator publishing & analytics, freelance project collaboration, and an extensible **Aurora AI** assistant inside **one single account**.

Users can begin as a casual viewer with timed, distraction-free sessions and later activate **Creator Mode** or **Freelance Mode** without creating a second account—preserving their User ID, followers, following list, saved library, and account settings.

---

## Core Modules

1. **Unified Authentication & 4-Role Onboarding** (`src/modules/authentication/`)
   - Single account supporting Casual User, Content Creator, Freelancer, and Content Creator + Freelancer onboarding.
   - Salted `scrypt` password hashing + HMAC-SHA256 bearer session tokens.
2. **Aurora Discover (`/` & `/explore`)** (`src/modules/discovery/`)
   - 8 categories: `Study`, `Entertainment`, `Sports`, `Motivation`, `Quick Break`, `Technology`, `Science`, `Creativity`.
   - Personalized timed sessions (`5`, `15`, or `30` minutes) with a calm **Session Completion Screen** and manual reel navigation (no forced endless autoplay).
   - Like, save, follow creators, comment, share, search, and report content.
3. **Aurora Creator (`/create`)** (`src/modules/creator/`)
   - Real MP4/WebM/MOV file upload to local backend storage (`backend/uploads/`) with MIME & 50 MB validation, clearly separated from demonstration storyboards.
   - Drafts & Published content management + Engagement Analytics overview.
   - Monetization module is visibly marked **Disabled in MVP** (no fake earnings).
4. **Aurora Work (`/work`)** (`src/modules/freelancing/`)
   - Freelancer View, Client View, and Talent Directory under one account.
   - 7 project categories, applications, status workflow (`pending` → `shortlisted` → `accepted` / `declined`), and direct client–freelancer messaging.
5. **Profile & Mode Management (`/profile`)** (`src/modules/profile/`)
   - Enable Creator or Freelance modes anytime and switch active mode without losing identity or social data.
6. **Aurora AI (`AuroraAIDrawer.tsx` + `backend/aiService.ts`)**
   - Server-side AI service layer with transparent **Local Heuristic Mode** when no external AI key is configured.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Lucide Icons
- **Backend:** Node.js, Express 5, Multer, built-in `node:sqlite` (`DatabaseSync`)
- **Testing:** Vitest, Testing Library, JSDOM

---

## Quick Start

```bash
cd Aurora
cp .env.example .env
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`
- Run tests: `npm test`
- Production build: `npm run build`

See [docs/SETUP_GUIDE.md](./docs/SETUP_GUIDE.md) and [docs/REVERSE_ENGINEERING_GUIDE.md](./docs/REVERSE_ENGINEERING_GUIDE.md) for full details.
