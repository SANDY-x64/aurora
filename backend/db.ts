/**
 * @file backend/db.ts
 * @description SQLite database initializer and relational data mappers for Aurora.
 *
 * 1. What this file does:
 *    Initializes the `node:sqlite` DatabaseSync connection, executes `schema.sql`,
 *    triggers initial demonstration seeding if empty, and maps relational rows into typed DTOs.
 * 2. Why this file exists:
 *    Encapsulates SQL queries and row hydration so Express routes stay clean and readable,
 *    and future migration to PostgreSQL/Supabase only requires adapting this data layer.
 * 3. Main exports:
 *    - `createDatabase(dbPath?)`
 *    - `getFullUserById(db, userId, viewerId?)`
 *    - `listVideos(db, filters, viewerId?)`
 *    - `getCreatorAnalytics(db, userId)`
 *    - `listProjects(db, filters, viewerId?)`
 * 4. Dependencies: `node:sqlite`, `node:fs`, `node:path`, `backend/seed/seedData.ts`, `src/types/index.ts`.
 * 5. Used by: `backend/server.ts` and backend integration tests.
 * 6. How to extend: Add query helpers here whenever new tables or joins are introduced.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { seedDatabaseIfEmpty } from './seed/seedData';
import type {
  AppMode,
  CreatorAnalyticsSummary,
  FreelanceProject,
  OnboardingChoice,
  PortfolioItem,
  PrivacySettings,
  ProjectApplication,
  ProjectCategory,
  UserAccount,
  VideoCategory,
  VideoItem,
  VisualPalette,
} from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createDatabase(customPath?: string): DatabaseSync {
  const dbPath =
    customPath ||
    process.env.AURORA_DB_PATH ||
    path.resolve(__dirname, 'aurora.sqlite');

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  const schemaPath = path.resolve(__dirname, 'schemas', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  seedDatabaseIfEmpty(db);
  return db;
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getFullUserById(
  db: DatabaseSync,
  userId: string,
  viewerId?: string
): UserAccount | null {
  const userRow = db
    .prepare(
      `SELECT id, email, username, display_name, bio, avatar_color,
              initial_selection, enabled_modes, active_mode, interests,
              privacy_settings, created_at
       FROM users WHERE id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;

  if (!userRow) return null;

  const creatorRow = db
    .prepare('SELECT tagline, creator_bio, primary_category FROM creator_profiles WHERE user_id = ?')
    .get(userId) as Record<string, unknown> | undefined;

  const freelanceRow = db
    .prepare(
      `SELECT headline, skills, experience_years, experience_summary,
              hourly_rate_min, hourly_rate_max, availability
       FROM freelance_profiles WHERE user_id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;

  const portfolioRows = db
    .prepare(
      `SELECT id, title, category, summary, link_url, created_at
       FROM portfolio_items WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(userId) as Array<Record<string, unknown>>;

  const followersCount = (
    db.prepare('SELECT COUNT(*) AS c FROM follows WHERE following_id = ?').get(userId) as { c: number }
  ).c;
  const followingCount = (
    db.prepare('SELECT COUNT(*) AS c FROM follows WHERE follower_id = ?').get(userId) as { c: number }
  ).c;
  const savedCount = (
    db.prepare('SELECT COUNT(*) AS c FROM saved_videos WHERE user_id = ?').get(userId) as { c: number }
  ).c;

  let isFollowing = false;
  if (viewerId && viewerId !== userId) {
    const f = db
      .prepare('SELECT 1 AS ok FROM follows WHERE follower_id = ? AND following_id = ?')
      .get(viewerId, userId);
    isFollowing = Boolean(f);
  }

  const portfolio: PortfolioItem[] = portfolioRows.map((p) => ({
    id: String(p.id),
    title: String(p.title),
    category: String(p.category) as ProjectCategory,
    summary: String(p.summary),
    linkUrl: p.link_url ? String(p.link_url) : undefined,
    createdAt: String(p.created_at),
  }));

  return {
    id: String(userRow.id),
    email: String(userRow.email),
    username: String(userRow.username),
    displayName: String(userRow.display_name),
    bio: String(userRow.bio || ''),
    avatarColor: String(userRow.avatar_color || '#4F46E5'),
    initialSelection: String(userRow.initial_selection) as OnboardingChoice,
    enabledModes: safeParseJson<AppMode[]>(String(userRow.enabled_modes), ['personal']),
    activeMode: String(userRow.active_mode) as AppMode,
    interests: safeParseJson<VideoCategory[]>(String(userRow.interests), ['Technology', 'Study']),
    privacySettings: safeParseJson<PrivacySettings>(String(userRow.privacy_settings), {
      showActivityStatus: true,
      allowClientMessages: true,
      publicSavedList: false,
    }),
    followersCount,
    followingCount,
    savedCount,
    isFollowing,
    creatorProfile: {
      tagline: creatorRow ? String(creatorRow.tagline || '') : '',
      creatorBio: creatorRow ? String(creatorRow.creator_bio || '') : '',
      primaryCategory: (creatorRow
        ? String(creatorRow.primary_category || 'Technology')
        : 'Technology') as VideoCategory,
    },
    freelanceProfile: {
      headline: freelanceRow ? String(freelanceRow.headline || '') : '',
      skills: freelanceRow ? safeParseJson<string[]>(String(freelanceRow.skills), []) : [],
      experienceYears: freelanceRow ? Number(freelanceRow.experience_years || 0) : 0,
      experienceSummary: freelanceRow ? String(freelanceRow.experience_summary || '') : '',
      hourlyRateMin: freelanceRow ? Number(freelanceRow.hourly_rate_min || 25) : 25,
      hourlyRateMax: freelanceRow ? Number(freelanceRow.hourly_rate_max || 75) : 75,
      availability: (freelanceRow
        ? String(freelanceRow.availability || 'available')
        : 'available') as 'available' | 'busy' | 'open_to_offers',
      portfolio,
    },
    createdAt: String(userRow.created_at),
  };
}

export interface VideoQueryFilters {
  category?: string;
  categories?: string[];
  search?: string;
  creatorId?: string;
  status?: 'published' | 'draft' | 'all';
  savedOnly?: boolean;
}

export function listVideos(
  db: DatabaseSync,
  filters: VideoQueryFilters,
  viewerId?: string
): VideoItem[] {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filters.status && filters.status !== 'all') {
    conditions.push('v.status = ?');
    params.push(filters.status);
  } else if (!filters.creatorId) {
    conditions.push("v.status = 'published'");
  }

  if (filters.creatorId) {
    conditions.push('v.creator_id = ?');
    params.push(filters.creatorId);
  }

  if (filters.category && filters.category !== 'All') {
    conditions.push('v.category = ?');
    params.push(filters.category);
  }

  if (filters.categories && filters.categories.length > 0) {
    const placeholders = filters.categories.map(() => '?').join(', ');
    conditions.push(`v.category IN (${placeholders})`);
    params.push(...filters.categories);
  }

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(v.title) LIKE ? OR LOWER(v.description) LIKE ? OR LOWER(v.tags) LIKE ? OR LOWER(u.display_name) LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  if (filters.savedOnly && viewerId) {
    conditions.push(
      'EXISTS (SELECT 1 FROM saved_videos sv WHERE sv.video_id = v.id AND sv.user_id = ?)'
    );
    params.push(viewerId);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT v.*, u.display_name AS creator_name, u.username AS creator_username
       FROM videos v
       JOIN users u ON u.id = v.creator_id
       ${whereClause}
       ORDER BY v.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((row) => mapVideoRow(db, row, viewerId));
}

export function mapVideoRow(
  db: DatabaseSync,
  row: Record<string, unknown>,
  viewerId?: string
): VideoItem {
  const videoId = String(row.id);
  const creatorId = String(row.creator_id);

  const likesCount = (
    db.prepare('SELECT COUNT(*) AS c FROM video_likes WHERE video_id = ?').get(videoId) as { c: number }
  ).c;
  const commentsCount = (
    db.prepare('SELECT COUNT(*) AS c FROM video_comments WHERE video_id = ?').get(videoId) as { c: number }
  ).c;
  const savesCount = (
    db.prepare('SELECT COUNT(*) AS c FROM saved_videos WHERE video_id = ?').get(videoId) as { c: number }
  ).c;

  let isLiked = false;
  let isSaved = false;
  let isFollowingCreator = false;

  if (viewerId) {
    isLiked = Boolean(
      db.prepare('SELECT 1 FROM video_likes WHERE user_id = ? AND video_id = ?').get(viewerId, videoId)
    );
    isSaved = Boolean(
      db.prepare('SELECT 1 FROM saved_videos WHERE user_id = ? AND video_id = ?').get(viewerId, videoId)
    );
    isFollowingCreator = Boolean(
      db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, creatorId)
    );
  }

  return {
    id: videoId,
    creatorId,
    creatorName: String(row.creator_name),
    creatorUsername: String(row.creator_username),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category) as VideoCategory,
    tags: safeParseJson<string[]>(String(row.tags), []),
    sourceType: String(row.source_type) as 'demo' | 'uploaded',
    videoUrl: row.video_url ? String(row.video_url) : undefined,
    mimeType: row.mime_type ? String(row.mime_type) : undefined,
    fileSizeBytes: row.file_size_bytes ? Number(row.file_size_bytes) : undefined,
    palette: String(row.palette || 'navy') as VisualPalette,
    durationSeconds: Number(row.duration_seconds || 45),
    status: String(row.status) as 'draft' | 'published',
    viewsCount: Number(row.views_count || 0),
    likesCount,
    commentsCount,
    savesCount,
    isLiked,
    isSaved,
    isFollowingCreator,
    createdAt: String(row.created_at),
  };
}

export function getCreatorAnalytics(db: DatabaseSync, userId: string): CreatorAnalyticsSummary {
  const videos = listVideos(db, { creatorId: userId, status: 'all' }, userId);
  const published = videos.filter((v) => v.status === 'published');
  const drafts = videos.filter((v) => v.status === 'draft');

  const totalViews = published.reduce((sum, v) => sum + v.viewsCount, 0);
  const totalLikes = published.reduce((sum, v) => sum + v.likesCount, 0);
  const totalSaves = published.reduce((sum, v) => sum + v.savesCount, 0);
  const totalComments = published.reduce((sum, v) => sum + v.commentsCount, 0);

  const engagementRatePercent =
    totalViews > 0
      ? Number((((totalLikes + totalSaves + totalComments) / totalViews) * 100).toFixed(1))
      : 0;

  const categoryCounts = new Map<VideoCategory, number>();
  for (const v of published) {
    categoryCounts.set(v.category, (categoryCounts.get(v.category) || 0) + v.viewsCount + 1);
  }
  let topCategory: VideoCategory | 'None' = 'None';
  let topScore = -1;
  for (const [cat, score] of categoryCounts.entries()) {
    if (score > topScore) {
      topScore = score;
      topCategory = cat;
    }
  }

  return {
    totalVideos: videos.length,
    publishedCount: published.length,
    draftCount: drafts.length,
    totalViews,
    totalLikes,
    totalSaves,
    totalComments,
    engagementRatePercent,
    topCategory,
    monetizationStatus: 'disabled_mvp',
  };
}

export function listProjects(
  db: DatabaseSync,
  filters: { category?: string; search?: string; clientId?: string },
  viewerId?: string
): FreelanceProject[] {
  const conditions: string[] = [];
  const params: string[] = [];

  if (filters.category && filters.category !== 'All') {
    conditions.push('p.category = ?');
    params.push(filters.category);
  }
  if (filters.clientId) {
    conditions.push('p.client_id = ?');
    params.push(filters.clientId);
  }
  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(p.title) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.required_skills) LIKE ?)'
    );
    params.push(term, term, term);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*, u.display_name AS client_name, u.username AS client_username
       FROM projects p
       JOIN users u ON u.id = p.client_id
       ${whereClause}
       ORDER BY p.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const projectId = String(row.id);
    const applicationsCount = (
      db.prepare('SELECT COUNT(*) AS c FROM applications WHERE project_id = ?').get(projectId) as {
        c: number;
      }
    ).c;

    const hasApplied = viewerId
      ? Boolean(
          db
            .prepare('SELECT 1 FROM applications WHERE project_id = ? AND freelancer_id = ?')
            .get(projectId, viewerId)
        )
      : false;

    return {
      id: projectId,
      clientId: String(row.client_id),
      clientName: String(row.client_name),
      clientUsername: String(row.client_username),
      title: String(row.title),
      description: String(row.description),
      category: String(row.category) as ProjectCategory,
      requiredSkills: safeParseJson<string[]>(String(row.required_skills), []),
      budgetType: String(row.budget_type) as 'fixed' | 'hourly',
      budgetMin: Number(row.budget_min),
      budgetMax: Number(row.budget_max),
      timeline: String(row.timeline),
      status: String(row.status) as FreelanceProject['status'],
      applicationsCount,
      hasApplied,
      createdAt: String(row.created_at),
    };
  });
}

export function mapApplicationRow(row: Record<string, unknown>): ProjectApplication {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    projectTitle: String(row.project_title),
    projectCategory: String(row.project_category) as ProjectCategory,
    clientId: String(row.client_id),
    freelancerId: String(row.freelancer_id),
    freelancerName: String(row.freelancer_name),
    freelancerUsername: String(row.freelancer_username),
    freelancerHeadline: String(row.freelancer_headline || ''),
    freelancerSkills: safeParseJson<string[]>(String(row.freelancer_skills || '[]'), []),
    coverLetter: String(row.cover_letter),
    proposedRate: Number(row.proposed_rate),
    estimatedDuration: String(row.estimated_duration),
    status: String(row.status) as ProjectApplication['status'],
    createdAt: String(row.created_at),
  };
}
