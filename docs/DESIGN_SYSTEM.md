# Design System

## Color Palette & Glowing Gradients

Aurora uses a warm tactile ivory & sandstone surface hierarchy paired with luminous glowing gradient rings and CTAs:

| Token | Value | Usage |
|---|---|---|
| `--aurora-ivory` | `#EBE2CC` | Primary page canvas, inputs, active surface highlights |
| `--aurora-sand` | `#DED6C1` | Cards, navigation sidebar, top header, drawers |
| `--aurora-parchment` | `#CFC6B1` | Secondary panels, pill containers, subtle chips |
| `--aurora-taupe` | `#B7B09E` | Borders, dividers, muted accents |
| Primary Ink (Light) | `#1F1B16` | High-contrast headings and body text |
| Muted Ink (Light) | `#5C5549` | Captions, metadata, placeholders |
| Dark Theme Canvas | `#141210` | Warm espresso dark-mode canvas (toggled via Header/Settings) |

### Glowing Gradient System
- **`.aurora-glow-backdrop`:** Soft radial ambient glow layers over `#EBE2CC` / `#DED6C1`.
- **`.aurora-glow-ring`:** Multi-stop Instagram-inspired glowing ring (`#F59E0B → #EC4899 → #8B5CF6 → #10B981`) for category stories, profile avatars, and brand marks.
- **`.aurora-glow-btn`:** Luminous primary gradient CTA (`#6366F1 → #EC4899 → #F59E0B`).
- **`.aurora-work-glow`:** Fiverr-inspired emerald-to-gold gradient accent (`#059669 → #10B981 → #F59E0B`) for freelance actions and gig banners.

## Base UI Models
- **Instagram Base Model:** Separate `/login` & `/register` stack, horizontal topic story circles with glowing rings, vertical `9:16` Reels viewport with right-side action rail, 3-column Explore tile grid, and glowing avatar profile header.
- **Fiverr Base Model:** Seller/Buyer mode switcher in `Aurora Work`, service category strip, gig/talent cards with starting rates and availability badges, and buyer project briefs.
