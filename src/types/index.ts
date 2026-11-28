/**
 * @file src/types/index.ts
 * @description Core TypeScript interfaces and domain types shared across the Aurora frontend and backend.
 *
 * 1. What this file does:
 *    Defines strongly-typed models for Aurora's unified account system, capability modes,
 *    video discovery, creator workspace, freelancing marketplace, safety reports, and Aurora AI.
 * 2. Why this file exists:
 *    Keeps data contracts consistent between React UI components, frontend services, and Express API routes.
 * 3. Main exports:
 *    - Account & Mode types: OnboardingChoice, AppMode, UserAccount, CreatorProfile, FreelanceProfile
 *    - Discovery & Creator types: VideoCategory, VideoItem, VideoComment, ViewingSessionConfig
 *    - Freelancing types: ProjectCategory, FreelanceProject, ProjectApplication, WorkMessage
 *    - AI & Safety types: AuroraAIMode, AuroraAIRequest, AuroraAIResponse, ContentReport
 * 4. Dependencies: None (pure TypeScript definitions).
 * 5. Used by: Almost every module in `src/` and `backend/`.
 * 6. How to extend: Add new domain fields here first, then update `backend/schemas/schema.sql` and API mappers.
 */

export type OnboardingChoice =
  | 'casual'
  | 'creator'
  | 'freelancer'
  | 'creator_freelancer';

export type AppMode = 'personal' | 'creator' | 'freelance';

export type ThemePreference = 'dark' | 'light';

export type VideoCategory =
  | 'Study'
  | 'Entertainment'
  | 'Sports'
  | 'Motivation'
  | 'Quick Break'
  | 'Technology'
  | 'Science'
  | 'Creativity';

export type ProjectCategory =
  | 'Web development'
  | 'Graphic design'
  | 'Video editing'
  | 'Content writing'
  | 'UI/UX design'
  | 'Digital marketing'
  | 'Software development';

export type VideoSourceType = 'demo' | 'uploaded';
export type VideoStatus = 'draft' | 'published';
export type VisualPalette = 'navy' | 'violet' | 'cyan' | 'emerald' | 'amber';

export interface PrivacySettings {
  showActivityStatus: boolean;
  allowClientMessages: boolean;
  publicSavedList: boolean;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: ProjectCategory;
  summary: string;
  linkUrl?: string;
  createdAt: string;
}

export interface CreatorProfile {
  tagline: string;
  creatorBio: string;
  primaryCategory: VideoCategory;
}

export interface FreelanceProfile {
  headline: string;
  skills: string[];
  experienceYears: number;
  experienceSummary: string;
  hourlyRateMin: number;
  hourlyRateMax: number;
  availability: 'available' | 'busy' | 'open_to_offers';
  portfolio: PortfolioItem[];
}

export interface UserAccount {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  initialSelection: OnboardingChoice;
  enabledModes: AppMode[];
  activeMode: AppMode;
  interests: VideoCategory[];
  privacySettings: PrivacySettings;
  followersCount: number;
  followingCount: number;
  savedCount: number;
  isFollowing?: boolean;
  creatorProfile: CreatorProfile;
  freelanceProfile: FreelanceProfile;
  createdAt: string;
}

export interface VideoItem {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorUsername: string;
  title: string;
  description: string;
  category: VideoCategory;
  tags: string[];
  sourceType: VideoSourceType;
  videoUrl?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  palette: VisualPalette;
  durationSeconds: number;
  status: VideoStatus;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowingCreator: boolean;
  createdAt: string;
}

export interface VideoComment {
  id: string;
  videoId: string;
  userId: string;
  username: string;
  displayName: string;
  body: string;
  createdAt: string;
}

export interface ViewingSessionConfig {
  categories: VideoCategory[];
  durationMinutes: 5 | 15 | 30;
  startedAt: number;
  completed: boolean;
  videosWatched: number;
}

export interface CreatorAnalyticsSummary {
  totalVideos: number;
  publishedCount: number;
  draftCount: number;
  totalViews: number;
  totalLikes: number;
  totalSaves: number;
  totalComments: number;
  engagementRatePercent: number;
  topCategory: VideoCategory | 'None';
  monetizationStatus: 'disabled_mvp';
}

export type ProjectStatus = 'open' | 'in_progress' | 'completed' | 'closed';
export type ApplicationStatus = 'pending' | 'shortlisted' | 'accepted' | 'declined';

export interface FreelanceProject {
  id: string;
  clientId: string;
  clientName: string;
  clientUsername: string;
  title: string;
  description: string;
  category: ProjectCategory;
  requiredSkills: string[];
  budgetType: 'fixed' | 'hourly';
  budgetMin: number;
  budgetMax: number;
  timeline: string;
  status: ProjectStatus;
  applicationsCount: number;
  hasApplied?: boolean;
  createdAt: string;
}

export interface ProjectApplication {
  id: string;
  projectId: string;
  projectTitle: string;
  projectCategory: ProjectCategory;
  clientId: string;
  freelancerId: string;
  freelancerName: string;
  freelancerUsername: string;
  freelancerHeadline: string;
  freelancerSkills: string[];
  coverLetter: string;
  proposedRate: number;
  estimatedDuration: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface WorkMessage {
  id: string;
  applicationId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
}

export type SocialMessageChannel = 'friend' | 'professional';

export interface SocialMessage {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  channel: SocialMessageChannel;
  body: string;
  createdAt: string;
}

export interface ContentReport {
  id: string;
  reporterId: string;
  targetType: 'video' | 'project' | 'user';
  targetId: string;
  reason: string;
  details: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export type AuroraAITask =
  | 'chat'
  | 'content_ideas'
  | 'suggest_captions'
  | 'content_schedule'
  | 'summarize_analytics'
  | 'suggest_freelance'
  | 'draft_proposal'
  | 'recommend_learning';

export interface AuroraAIRequest {
  task: AuroraAITask;
  prompt: string;
  context?: {
    activeMode?: AppMode;
    interests?: VideoCategory[];
    skills?: string[];
    projectTitle?: string;
    analytics?: CreatorAnalyticsSummary;
  };
}

export interface AuroraAIResponse {
  reply: string;
  providerMode: 'local-heuristic' | 'external-api';
  modelLabel: string;
  disclaimer: string;
  suggestions: string[];
}
