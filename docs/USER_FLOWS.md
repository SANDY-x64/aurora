# User Flows

## 1. Unified Registration & Four-Role Onboarding
1. Visitor opens `/auth` and chooses **Create Account**.
2. Enters name, username, email, and password (8+ chars).
3. Selects one of four onboarding options (`Casual User`, `Content Creator`, `Freelancer`, `Content Creator + Freelancer`) and initial interests.
4. Backend creates ONE `users` record, stores `initial_selection`, sets `enabled_modes`, and issues a signed session token.

## 2. Mode Activation & Switching
1. A Casual User (`enabledModes: ['personal']`) visits **Profile** (`/profile`), **Create** (`/create`), or **Work** (`/work`).
2. Clicking **Activate Creator Mode** or **Activate Freelance Mode** sends `POST /api/profile/modes/enable`.
3. Their `User ID`, followers, following, and saved reels remain untouched.
4. They can switch `activeMode` anytime via the header `ModeBadgeSwitcher` or Profile Mode Management card.

## 3. Intentional Reels Discovery Session
1. On **Home** (`/`), user selects 1–8 categories (`Study`, `Science`, `Technology`, etc.) and picks a session limit (`5`, `15`, or `30` minutes).
2. Clicking **Start Session** loads matching reels and starts the countdown timer.
3. User manually advances reels (`Prev`/`Next`), plays uploaded videos or labeled demo storyboards, likes, saves, comments, follows, or reports.
4. When the timer reaches `00:00` or the user clicks **End Session**, Aurora transitions to the **Intentional Session Complete** screen with summary metrics and options to start a new session or exit to saved content.

## 4. Creator Upload & Draft Lifecycle
1. Creator opens **Create** (`/create`).
2. Attaches an MP4/WebM/MOV file (saved to `backend/uploads/`) OR leaves the file empty to create a labeled **Demo Storyboard**.
3. Saves as **Draft** or publishes immediately; manages drafts, published items, and engagement analytics from the same workspace.

## 5. Dual Freelancer & Client Collaboration
1. On **Work** (`/work`), user switches between **Freelancer View**, **Client View**, and **Talent** directory using the same account.
2. Freelancers filter projects across 7 categories, optionally draft a cover letter with Aurora AI, submit applications, and message clients.
3. Clients post requirements, review incoming proposals, update status (`shortlisted` / `accepted` / `declined`), and coordinate via application message threads.
