/**
 * @file src/constants/aurora.ts
 * @description Centralized domain constants, category lists, onboarding definitions, and upload limits.
 *
 * 1. What this file does:
 *    Provides single-source-of-truth lists for video categories, freelance project categories,
 *    onboarding role cards, viewing session durations, and file upload safety constraints.
 * 2. Why this file exists:
 *    Prevents magic strings across UI components, validators, and backend endpoints.
 * 3. Dependencies: `src/types/index.ts`.
 * 4. Used by: Onboarding, Discovery, Creator, Freelancing, Profile, and Validation utilities.
 */

import type {
  AppMode,
  OnboardingChoice,
  ProjectCategory,
  VideoCategory,
  VisualPalette,
} from '../types';

export const VIDEO_CATEGORIES: readonly VideoCategory[] = [
  'Study',
  'Entertainment',
  'Sports',
  'Motivation',
  'Quick Break',
  'Technology',
  'Science',
  'Creativity',
] as const;

export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  'Web development',
  'Graphic design',
  'Video editing',
  'Content writing',
  'UI/UX design',
  'Digital marketing',
  'Software development',
] as const;

export const SESSION_DURATIONS: readonly (5 | 15 | 30)[] = [5, 15, 30] as const;

export const VISUAL_PALETTES: readonly { id: VisualPalette; label: string; gradient: string }[] = [
  { id: 'navy', label: 'Deep Navy', gradient: 'from-slate-950 via-blue-950 to-indigo-950' },
  { id: 'violet', label: 'Aurora Violet', gradient: 'from-indigo-950 via-violet-900 to-slate-950' },
  { id: 'cyan', label: 'Arctic Blue', gradient: 'from-slate-950 via-cyan-950 to-blue-900' },
  { id: 'emerald', label: 'Boreal Teal', gradient: 'from-slate-950 via-emerald-950 to-teal-900' },
  { id: 'amber', label: 'Horizon Dusk', gradient: 'from-slate-950 via-amber-950 to-indigo-950' },
] as const;

export interface OnboardingOptionMeta {
  id: OnboardingChoice;
  title: string;
  subtitle: string;
  defaultModes: AppMode[];
  defaultActiveMode: AppMode;
  highlights: string[];
}

export const ONBOARDING_OPTIONS: readonly OnboardingOptionMeta[] = [
  {
    id: 'casual',
    title: 'Casual User',
    subtitle: 'Discover curated short videos with intentional viewing sessions.',
    defaultModes: ['personal'],
    defaultActiveMode: 'personal',
    highlights: [
      'Personalized 5, 15, or 30 min sessions',
      'Like, save, comment & follow creators',
      'Activate Creator or Freelance mode anytime later',
    ],
  },
  {
    id: 'creator',
    title: 'Content Creator',
    subtitle: 'Publish original short videos, manage drafts, and inspect analytics.',
    defaultModes: ['personal', 'creator'],
    defaultActiveMode: 'creator',
    highlights: [
      'Full social discovery access included',
      'Upload videos, manage drafts & published reels',
      'Views, saves, and engagement analytics',
    ],
  },
  {
    id: 'freelancer',
    title: 'Freelancer',
    subtitle: 'Showcase skills & portfolio, find projects, and collaborate with clients.',
    defaultModes: ['personal', 'freelance'],
    defaultActiveMode: 'freelance',
    highlights: [
      'Full social discovery access included',
      'Professional profile, skills & portfolio showcase',
      'Apply to projects or post client listings',
    ],
  },
  {
    id: 'creator_freelancer',
    title: 'Content Creator + Freelancer',
    subtitle: 'Unlock the complete Aurora ecosystem in one unified account.',
    defaultModes: ['personal', 'creator', 'freelance'],
    defaultActiveMode: 'creator',
    highlights: [
      'Switch seamlessly between Personal, Creator & Freelance',
      'Keep one username, followers & saved library',
      'Access Creator Studio, Work Marketplace & Aurora AI',
    ],
  },
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB limit for MVP safety

export const REPORT_REASONS = [
  'Spam or misleading content',
  'Copyright or ownership concern',
  'Harassment or unsafe behavior',
  'Misrepresented demonstration vs real claim',
  'Inappropriate category or off-topic',
] as const;
