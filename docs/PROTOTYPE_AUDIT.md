# Prototype Audit — Version A (`Aurora AI`)

> **Audit Note:** The Version A HTML snippet provided in the project specification ends inside `#view-profile` (prior to the closing profile markup, bottom navigation bar, Aurora AI drawer, and `<script>` block). This audit documents everything directly observed in the provided code and explicitly notes the truncated portions.

---

## 1. Existing Screens & Layouts

| View ID | Purpose | Observed Layout |
|---|---|---|
| `#phone-frame` (Shell) | Outer wrapper | Centers a fixed `402px × 832px` phone chassis on `sm+` viewports (`100dvh` on mobile) with a fake `9:41` status bar and notch. |
| `#top-search-header` | Persistent floating bar | Absolute-positioned pill search input with an overlapping circular glowing "Aurora AI" orb button on the bottom-right corner. |
| `#view-reels` | Home / Reels Feed | Full-height vertical scroll-snap container (`scroll-snap-type: y mandatory`). Populated dynamically (JS omitted in snippet). |
| `#view-search` | Explore & Discovery | Scrollable column (`pt-24 pb-28`) with horizontal category chips, a "Trending Aurora AI Prompts" card, and a 2-column `#search-results-grid`. |
| `#view-content` | Content Studio | Dual-tab switcher (`Saved Favorites` vs `+ Add & Create`) containing a draft/publish form with an "Aurora AI Auto-Draft" button. |
| `#view-profile` | User Profile | Avatar ring with verified badge icon at the top (remaining markup truncated in prompt). |

---

## 2. Available UI Components

- **Top Search Pill & Overlapping AI Orb** (`#top-search-pill`, `#top-aurora-orb-btn`)
- **Toast Banner** (`#toast-banner`)
- **Category Filter Chips** (`All`, `AI Art`, `Sci-Fi`, `Nature`, `Soundscapes`)
- **Prompt Suggestion Buttons** (`.trend-prompt-btn`)
- **Dual-Tab Switcher & Creation Form** (text inputs, textarea, category & color-palette `<select>`s, primary CTA button)
- **CSS Keyframe Animations**: `auroraSpin`, `pulseGlow`, `floatWave`, `heartPop`, `bounceDot`

---

## 3. Navigation Structure

- **Top Persistent Layer:** Global search input + floating Aurora AI orb accessible across views.
- **Bottom Navigation (inferred from `pb-28` spacing and `[▷+]` reference):** Mobile tab bar switching between Reels, Search, Content (`[▷+]`), and Profile. No freelancing (`Work`) destination exists.

---

## 4. Color Palette & Typography

- **Theme:** Dark-only (`class="dark"`).
- **Colors:**
  - Backdrop: `#05070B`
  - Obsidian Base: `#0B0D14`
  - Surface: `#131722`
  - Accents: Emerald (`#10B981`), Cyan (`#06B6D4`), Violet (`#8B5CF6`), Pink (`#EC4899` in orb ring)
- **Typography:** `Inter` (sans body) and `Plus Jakarta Sans` (display headings), loaded via Google Fonts CDN.

---

## 5. Existing Functionality (Observed)

- Tailwind CDN configuration with custom colors and font families.
- Vertical snap-scroll CSS rules for short-form reels.
- Static markup for search filtering, category chips, trending prompt pills, saved favorites tab, and a reel creation form with theme/category selectors.
- *(Note: Interactive JavaScript handlers were truncated from the provided Version A code.)*

---

## 6. Missing Features (Compared to Aurora Product Spec)

1. **Unified Account & Authentication:** No sign-up, login, password hashing, session management, or protected routes.
2. **Four-User Onboarding & Mode Switching:** No support for Casual User, Content Creator, Freelancer, or Creator + Freelancer capabilities within a single account.
3. **Intentional Reels Discovery:** Missing the 8 core categories (`Study`, `Entertainment`, `Sports`, `Motivation`, `Quick Break`, `Technology`, `Science`, `Creativity`), session duration selector (5 / 15 / 30 min), and intentional session completion screen.
4. **Social Interactions & Safety:** No comments drawer, share workflow, creator follow state, or content reporting/moderation.
5. **Creator Workspace:** No creator analytics, draft vs. published lifecycle, or real file-upload validation / backend storage interface.
6. **Freelancing Ecosystem (`Aurora Work`):** Completely absent — no freelancer profiles, skills, portfolios, project discovery, applications, or client project posting/review.
7. **Aurora AI Service Architecture:** Only a glowing orb button and a static "Magic Draft" button; no modular AI service layer, context-aware assistant drawer, or backend proxy for API credentials.
8. **Light Theme & Responsive Desktop Layout:** No light mode, no tablet/desktop layout, and no persistent data/backend architecture.

---

## 7. Poor UX & Accessibility Decisions

1. **Desktop Screen Waste:** Wrapping the entire app in a `402px × 832px` fake smartphone frame with a hardcoded `9:41` status bar degrades laptop/desktop usability.
2. **Accessibility Barriers:**
   - `<meta name="viewport" ... maximum-scale=1.0, user-scalable=no>` blocks pinch-to-zoom.
   - `select-none` on `#phone-frame` prevents users from selecting or copying text.
3. **Overlapping Floating Header:** Positioning `#top-aurora-orb-btn` at `-bottom-3 right-1.5` with a `-bottom-3.5` micro badge overlaps the search pill border and risks obscuring content underneath.
4. **Conflated Studio View:** Mixing "Saved Favorites" (consumer bookmarking) with "+ Add & Create" (creator publishing) blurs casual and creator workflows.
5. **Visual Overload:** Continuous `animate-ping` on toast dots, constant spinning conic gradients, and heavy neon glows reduce readability and professionalism.
6. **No Real/Demo Distinction:** Forms imply publishing/AI drafting without distinguishing local demo state from persisted backend storage.

---

## 8. Responsive Design Problems

- Hardcoded mobile dimensions (`sm:w-[402px] sm:h-[832px]`) prevent responsive breakpoints on tablets (`md`), laptops (`lg`), and desktops (`xl`).
- Fixed `pt-24 pb-28` paddings break if header/nav heights change or wrap.
- No adaptive desktop navigation (e.g., left sidebar + workspace grid on large screens vs. bottom tab bar on mobile).

---

## 9. Features Worth Preserving

- **Typography Pairing:** `Inter` + `Plus Jakarta Sans` gives clean hierarchy and modern legibility.
- **Deep Obsidian/Navy Visual Identity:** Preserved and refined into deep navy + violet/cyan accents, complemented by a clean light theme.
- **Persistent Aurora AI Entry Point:** Keeping Aurora AI one click away across screens — redesigned into a clean, non-overlapping header/sidebar trigger opening a dedicated assistant drawer.
- **Vertical Snap-Scroll Reels & Quick Feedback:** Preserving smooth snap-scrolling and double-tap/button feedback while adding intentional session timers, accessibility controls, and a session-end reflection screen.
- **Category Chip & Prompt Discovery Pattern:** Fast pill-based filtering carried forward into both Explore and Work modules.

---

## 10. Redesign Plan for Aurora MVP

1. **True Responsive App Shell:** Mobile bottom navigation (`Home`, `Explore`, `Create`, `Work`, `Profile`) + Desktop/Tablet collapsible sidebar navigation + top bar with global search, theme toggle, mode indicator, and Aurora AI trigger.
2. **Modular React + TypeScript + Vite + Tailwind Architecture** paired with an **Express + Node `node:sqlite` Backend** (with clean service interfaces ready for Supabase/PostgreSQL migration).
3. **Single-Account Capability Architecture:** One `User` record with `initial_selection`, `enabled_modes`, `active_mode`, and shared social graph (`followers`, `following`, `saved_videos`).
4. **Honest Demo vs. Persisted Distinction:** Local video uploads save to backend storage with MIME/size validation; demonstration reels and local AI heuristic responses are explicitly labeled as demonstration/local-mode content.
