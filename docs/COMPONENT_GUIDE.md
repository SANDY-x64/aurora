# Component Guide

## Shared Primitives (`src/components/`)

- **`Button.tsx`**: Variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), loading state, keyboard focus rings.
- **`Card.tsx`**: Consistent rounded surface container adapting to light and dark themes.
- **`Badge.tsx`**: Semantic status pills (`neutral`, `indigo`, `sky`, `emerald`, `amber`, `rose`, `violet`).
- **`Modal.tsx`**: Accessible backdrop-dismissible dialog with Escape key handling.
- **`ReportModal.tsx`**: Reusable safety reporting modal connected to `POST /api/reports`.
- **`FormField.tsx`**: Standardized label, input styling (`INPUT_CLASSES`), validation error text, and helper text.
- **`AppShell.tsx`**: Responsive layout shell (left sidebar on `lg+`, bottom tab bar on mobile/tablet, global search header, theme toggle, Aurora AI drawer trigger).
- **`ModeBadgeSwitcher.tsx`**: Inline active-mode switcher (`Personal` / `Creator` / `Freelance`).

## Domain Modules (`src/modules/`)

- **`authentication/`**: `AuthPage.tsx`, `OnboardingRolePicker.tsx`
- **`discovery/`**: `HomeFeedPage.tsx`, `ReelCard.tsx`, `ExplorePage.tsx`
- **`creator/`**: `CreatorStudioPage.tsx`
- **`freelancing/`**: `WorkPage.tsx`
- **`profile/`**: `ProfilePage.tsx`
- **`assistant/`**: `AuroraAIDrawer.tsx`
