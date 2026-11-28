/**
 * @file backend/server.ts
 * @description Express REST API server for Aurora (Auth, Unified Modes, Discovery, Creator, Work, AI).
 *
 * 1. What this file does:
 *    Exposes REST endpoints backed by SQLite, handles multipart video file uploads into `backend/uploads/`,
 *    enforces authentication, capability-based mode checks, input validation, and rate limiting.
 * 2. Why this file exists:
 *    Provides a real, testable backend API so frontend services never fake persistence or expose AI keys.
 * 3. Main exports:
 *    - `createApp(db)`: Builds an Express app instance (used both by the standalone server and integration tests).
 * 4. Dependencies: `express`, `cors`, `multer`, `backend/db.ts`, `backend/security.ts`, `backend/aiService.ts`.
 * 5. Used by: `npm run dev` (`tsx watch backend/server.ts`) and `tests/integration/`.
 * 6. How to extend: Add modular route files under `backend/routes/` if the API grows beyond MVP scope.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import multer from 'multer';
import type { DatabaseSync } from 'node:sqlite';
import {
  createDatabase,
  getCreatorAnalytics,
  getFullUserById,
  listProjects,
  listVideos,
  mapApplicationRow,
  mapVideoRow,
} from './db';
import {
  createRateLimiter,
  createSessionToken,
  hashPassword,
  isValidEmail,
  isValidUsername,
  sanitizeText,
  verifyPassword,
  verifySessionToken,
} from './security';
import { generateAuroraAIResponse } from './aiService';
import {
  ALLOWED_VIDEO_MIME_TYPES,
  MAX_VIDEO_UPLOAD_BYTES,
  ONBOARDING_OPTIONS,
  PROJECT_CATEGORIES,
  VIDEO_CATEGORIES,
} from '../src/constants/aurora';
import type { AppMode, AuroraAIRequest, OnboardingChoice, VideoCategory } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

interface AuthedRequest extends Request {
  userId?: string;
}

function getBearerUserId(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return undefined;
  const token = auth.slice(7).trim();
  const payload = verifySessionToken(token);
  return payload?.userId;
}

export function createApp(db: DatabaseSync) {
  const app = express();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  const authLimiter = createRateLimiter(30, 60_000);
  const writeLimiter = createRateLimiter(80, 60_000);

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
      const safeExt = ['.mp4', '.webm', '.mov'].includes(ext) ? ext : '.mp4';
      cb(null, `aurora-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: MAX_VIDEO_UPLOAD_BYTES },
    fileFilter: (_req, file, cb) => {
      if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Unsupported video format. Please upload MP4, WebM, or MOV.'));
      }
    },
  });

  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const userId = getBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    const user = getFullUserById(db, userId);
    if (!user) {
      res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
      return;
    }
    req.userId = userId;
    next();
  }

  function requireEnabledMode(mode: AppMode) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const user = req.userId ? getFullUserById(db, req.userId) : null;
      if (!user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (!user.enabledModes.includes(mode)) {
        res.status(403).json({
          error: `Please enable ${mode} mode in your Profile settings before using this feature.`,
        });
        return;
      }
      next();
    };
  }

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'aurora-api', timestamp: new Date().toISOString() });
  });

  // Public demo account metadata (no secrets) for easy evaluator sign-in
  app.get('/api/users/demo-accounts', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT id, email, username, display_name, initial_selection, enabled_modes, active_mode
         FROM users WHERE email LIKE '%@aurora.demo' ORDER BY created_at ASC`
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      accounts: rows.map((r) => ({
        id: String(r.id),
        email: String(r.email),
        username: String(r.username),
        displayName: String(r.display_name),
        initialSelection: String(r.initial_selection),
        enabledModes: JSON.parse(String(r.enabled_modes)),
        activeMode: String(r.active_mode),
      })),
    });
  });

  // Auth: Register unified account with 1 of 4 onboarding selections
  app.post('/api/auth/register', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const username = sanitizeText(req.body?.username, 30).toLowerCase();
    const displayName = sanitizeText(req.body?.displayName, 60);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const initialSelection = req.body?.initialSelection as OnboardingChoice;
    const interestsInput = Array.isArray(req.body?.interests) ? req.body.interests : ['Technology', 'Study'];

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidUsername(username)) {
      res.status(400).json({
        error: 'Username must be 3–28 characters (letters, numbers, dot, underscore, hyphen).',
      });
      return;
    }
    if (displayName.length < 2) {
      res.status(400).json({ error: 'Display name must be at least 2 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const onboardingMeta = ONBOARDING_OPTIONS.find((o) => o.id === initialSelection);
    if (!onboardingMeta) {
      res.status(400).json({ error: 'Invalid onboarding role selection.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ? OR username = ?')
      .get(email, username);
    if (existing) {
      res.status(409).json({ error: 'An account with this email or username already exists.' });
      return;
    }

    const validInterests = (interestsInput as string[]).filter((c): c is VideoCategory =>
      (VIDEO_CATEGORIES as readonly string[]).includes(c)
    );
    const finalInterests = validInterests.length > 0 ? validInterests : ['Technology', 'Study'];

    const userId = `usr_${crypto.randomBytes(8).toString('hex')}`;
    const now = new Date().toISOString();
    const paletteColors = ['#4F46E5', '#0EA5E9', '#7C3AED', '#059669'];
    const avatarColor = paletteColors[Math.floor(Math.random() * paletteColors.length)];

    db.prepare(
      `INSERT INTO users (
        id, email, username, display_name, password_hash, bio, avatar_color,
        initial_selection, enabled_modes, active_mode, interests, privacy_settings, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      email,
      username,
      displayName,
      hashPassword(password),
      sanitizeText(req.body?.bio, 240),
      avatarColor,
      onboardingMeta.id,
      JSON.stringify(onboardingMeta.defaultModes),
      onboardingMeta.defaultActiveMode,
      JSON.stringify(finalInterests),
      JSON.stringify({
        showActivityStatus: true,
        allowClientMessages: true,
        publicSavedList: false,
      }),
      now
    );

    db.prepare(
      'INSERT INTO creator_profiles (user_id, tagline, creator_bio, primary_category) VALUES (?, ?, ?, ?)'
    ).run(userId, '', '', finalInterests[0] || 'Technology');

    const initialSkills = Array.isArray(req.body?.skills)
      ? (req.body.skills as unknown[]).map((s) => sanitizeText(s, 40)).filter(Boolean)
      : [];

    db.prepare(
      `INSERT INTO freelance_profiles (
        user_id, headline, skills, experience_years, experience_summary,
        hourly_rate_min, hourly_rate_max, availability
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      sanitizeText(req.body?.headline, 100),
      JSON.stringify(initialSkills),
      0,
      '',
      30,
      70,
      'available'
    );

    const user = getFullUserById(db, userId, userId);
    const token = createSessionToken(userId);
    res.status(201).json({ token, user });
  });

  // Auth: Login
  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const row = db
      .prepare('SELECT id, password_hash FROM users WHERE email = ? OR username = ?')
      .get(email, email) as { id: string; password_hash: string } | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid credentials. Please verify your email and password.' });
      return;
    }

    const user = getFullUserById(db, row.id, row.id);
    const token = createSessionToken(row.id);
    res.json({ token, user });
  });

  // Auth: Current session user
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = getFullUserById(db, req.userId!, req.userId);
    res.json({ user });
  });

  // Profile: Update personal, creator, or freelance info
  app.patch('/api/profile/me', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const userId = req.userId!;
    const current = getFullUserById(db, userId, userId);
    if (!current) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const displayName = sanitizeText(req.body?.displayName, 60) || current.displayName;
    const bio =
      req.body?.bio !== undefined ? sanitizeText(req.body.bio, 400) : current.bio;
    const interests = Array.isArray(req.body?.interests)
      ? (req.body.interests as string[]).filter((c): c is VideoCategory =>
          (VIDEO_CATEGORIES as readonly string[]).includes(c)
        )
      : current.interests;

    const privacySettings = req.body?.privacySettings
      ? {
          showActivityStatus: Boolean(req.body.privacySettings.showActivityStatus),
          allowClientMessages: Boolean(req.body.privacySettings.allowClientMessages),
          publicSavedList: Boolean(req.body.privacySettings.publicSavedList),
        }
      : current.privacySettings;

    db.prepare(
      `UPDATE users SET display_name = ?, bio = ?, interests = ?, privacy_settings = ? WHERE id = ?`
    ).run(
      displayName,
      bio,
      JSON.stringify(interests.length ? interests : current.interests),
      JSON.stringify(privacySettings),
      userId
    );

    if (req.body?.creatorProfile) {
      const cp = req.body.creatorProfile;
      const primaryCategory = (VIDEO_CATEGORIES as readonly string[]).includes(cp.primaryCategory)
        ? cp.primaryCategory
        : current.creatorProfile.primaryCategory;
      db.prepare(
        `UPDATE creator_profiles SET tagline = ?, creator_bio = ?, primary_category = ? WHERE user_id = ?`
      ).run(
        sanitizeText(cp.tagline, 100),
        sanitizeText(cp.creatorBio, 500),
        primaryCategory,
        userId
      );
    }

    if (req.body?.freelanceProfile) {
      const fp = req.body.freelanceProfile;
      const skills = Array.isArray(fp.skills)
        ? (fp.skills as unknown[]).map((s) => sanitizeText(s, 40)).filter(Boolean)
        : current.freelanceProfile.skills;
      const rateMin = Math.max(5, Number(fp.hourlyRateMin) || current.freelanceProfile.hourlyRateMin);
      const rateMax = Math.max(rateMin, Number(fp.hourlyRateMax) || current.freelanceProfile.hourlyRateMax);
      const availability = ['available', 'busy', 'open_to_offers'].includes(fp.availability)
        ? fp.availability
        : current.freelanceProfile.availability;

      db.prepare(
        `UPDATE freelance_profiles
         SET headline = ?, skills = ?, experience_years = ?, experience_summary = ?,
             hourly_rate_min = ?, hourly_rate_max = ?, availability = ?
         WHERE user_id = ?`
      ).run(
        sanitizeText(fp.headline, 120),
        JSON.stringify(skills),
        Math.max(0, Math.min(60, Number(fp.experienceYears) || 0)),
        sanitizeText(fp.experienceSummary, 800),
        rateMin,
        rateMax,
        availability,
        userId
      );
    }

    res.json({ user: getFullUserById(db, userId, userId) });
  });

  // Profile: Enable Creator or Freelance mode on existing account (NO second account!)
  app.post('/api/profile/modes/enable', requireAuth, (req: AuthedRequest, res) => {
    const mode = req.body?.mode as AppMode;
    if (!['personal', 'creator', 'freelance'].includes(mode)) {
      res.status(400).json({ error: 'Invalid capability mode.' });
      return;
    }

    const user = getFullUserById(db, req.userId!, req.userId)!;
    const nextModes = Array.from(new Set<AppMode>([...user.enabledModes, mode]));
    const switchNow = Boolean(req.body?.switchNow);
    const nextActive = switchNow ? mode : user.activeMode;

    db.prepare('UPDATE users SET enabled_modes = ?, active_mode = ? WHERE id = ?').run(
      JSON.stringify(nextModes),
      nextActive,
      user.id
    );

    res.json({ user: getFullUserById(db, user.id, user.id) });
  });

  // Profile: Switch active mode among enabled modes
  app.post('/api/profile/modes/switch', requireAuth, (req: AuthedRequest, res) => {
    const mode = req.body?.mode as AppMode;
    const user = getFullUserById(db, req.userId!, req.userId)!;

    if (!user.enabledModes.includes(mode)) {
      res.status(403).json({ error: `Mode "${mode}" is not enabled on your account yet.` });
      return;
    }

    db.prepare('UPDATE users SET active_mode = ? WHERE id = ?').run(mode, user.id);
    res.json({ user: getFullUserById(db, user.id, user.id) });
  });

  // Portfolio items (Freelancer capability)
  app.post(
    '/api/profile/portfolio',
    requireAuth,
    requireEnabledMode('freelance'),
    (req: AuthedRequest, res) => {
      const title = sanitizeText(req.body?.title, 100);
      const summary = sanitizeText(req.body?.summary, 400);
      const category = sanitizeText(req.body?.category, 50);
      const linkUrl = sanitizeText(req.body?.linkUrl, 200);

      if (title.length < 3 || summary.length < 10) {
        res.status(400).json({ error: 'Portfolio title and summary are required.' });
        return;
      }
      if (!(PROJECT_CATEGORIES as readonly string[]).includes(category)) {
        res.status(400).json({ error: 'Invalid portfolio category.' });
        return;
      }

      const id = `port_${crypto.randomBytes(6).toString('hex')}`;
      db.prepare(
        `INSERT INTO portfolio_items (id, user_id, title, category, summary, link_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, req.userId!, title, category, summary, linkUrl, new Date().toISOString());

      res.status(201).json({ user: getFullUserById(db, req.userId!, req.userId) });
    }
  );

  app.delete('/api/profile/portfolio/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM portfolio_items WHERE id = ? AND user_id = ?').run(
      String(req.params.id),
      req.userId!
    );
    res.json({ user: getFullUserById(db, req.userId!, req.userId) });
  });

  // Users directory: Creators & Freelancers + Follow toggle
  app.get('/api/users/creators', (req, res) => {
    const viewerId = getBearerUserId(req);
    const search = sanitizeText(req.query.search, 80).toLowerCase();
    const rows = db
      .prepare('SELECT id FROM users ORDER BY created_at DESC')
      .all() as Array<{ id: string }>;

    const users = rows
      .map((r) => getFullUserById(db, r.id, viewerId))
      .filter((u): u is NonNullable<typeof u> => Boolean(u && u.enabledModes.includes('creator')))
      .filter((u) => {
        if (!search) return true;
        return (
          u.displayName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.creatorProfile.tagline.toLowerCase().includes(search)
        );
      });

    res.json({ creators: users });
  });

  app.get('/api/users/freelancers', (req, res) => {
    const viewerId = getBearerUserId(req);
    const search = sanitizeText(req.query.search, 80).toLowerCase();
    const rows = db
      .prepare('SELECT id FROM users ORDER BY created_at DESC')
      .all() as Array<{ id: string }>;

    const users = rows
      .map((r) => getFullUserById(db, r.id, viewerId))
      .filter((u): u is NonNullable<typeof u> => Boolean(u && u.enabledModes.includes('freelance')))
      .filter((u) => {
        if (!search) return true;
        return (
          u.displayName.toLowerCase().includes(search) ||
          u.freelanceProfile.headline.toLowerCase().includes(search) ||
          u.freelanceProfile.skills.some((s) => s.toLowerCase().includes(search))
        );
      });

    res.json({ freelancers: users });
  });

  app.post('/api/users/:id/follow', requireAuth, (req: AuthedRequest, res) => {
    const targetId = String(req.params.id);
    if (targetId === req.userId) {
      res.status(400).json({ error: 'You cannot follow yourself.' });
      return;
    }
    const exists = db
      .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
      .get(req.userId!, targetId);

    if (exists) {
      db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(
        req.userId!,
        targetId
      );
      res.json({ following: false });
    } else {
      db.prepare('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').run(
        req.userId!,
        targetId,
        new Date().toISOString()
      );
      res.json({ following: true });
    }
  });

  // Videos / Reels Discovery & Creator Content
  app.get('/api/videos', (req, res) => {
    const viewerId = getBearerUserId(req);
    const categoriesParam = typeof req.query.categories === 'string' ? req.query.categories : '';
    const categories = categoriesParam
      ? categoriesParam.split(',').map((c) => c.trim()).filter(Boolean)
      : undefined;

    const videos = listVideos(
      db,
      {
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        categories,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        creatorId: typeof req.query.creatorId === 'string' ? req.query.creatorId : undefined,
        status:
          req.query.status === 'draft' || req.query.status === 'all'
            ? req.query.status
            : 'published',
        savedOnly: req.query.savedOnly === 'true',
      },
      viewerId
    );

    res.json({ videos });
  });

  // Create/Upload video (supports real multipart file upload OR draft/demo metadata)
  app.post(
    '/api/videos',
    requireAuth,
    requireEnabledMode('creator'),
    writeLimiter,
    (req: AuthedRequest, res: Response, next: NextFunction) => {
      upload.single('videoFile')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Video file upload validation failed.' });
          return;
        }
        next();
      });
    },
    (req: AuthedRequest, res: Response) => {
      const title = sanitizeText(req.body?.title, 120);
      const description = sanitizeText(req.body?.description, 600);
      const category = sanitizeText(req.body?.category, 40);
      const status = req.body?.status === 'draft' ? 'draft' : 'published';
      const palette = ['navy', 'violet', 'cyan', 'emerald', 'amber'].includes(req.body?.palette)
        ? req.body.palette
        : 'navy';

      if (title.length < 3 || description.length < 5) {
        res.status(400).json({ error: 'Please provide a video title and description.' });
        return;
      }
      if (!(VIDEO_CATEGORIES as readonly string[]).includes(category)) {
        res.status(400).json({ error: 'Invalid video category.' });
        return;
      }

      const rawTags = typeof req.body?.tags === 'string' ? req.body.tags : '';
      const tags = rawTags
        .split(',')
        .map((t: string) => sanitizeText(t.replace(/^#/, ''), 25))
        .filter(Boolean)
        .slice(0, 8);

      const file = req.file;
      const sourceType = file ? 'uploaded' : 'demo';
      const videoUrl = file ? `/uploads/${file.filename}` : '';

      const id = `vid_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO videos (
          id, creator_id, title, description, category, tags, source_type,
          video_url, mime_type, file_size_bytes, palette, duration_seconds, status, views_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        id,
        req.userId!,
        title,
        description,
        category,
        JSON.stringify(tags),
        sourceType,
        videoUrl,
        file?.mimetype || '',
        file?.size || 0,
        palette,
        Math.max(15, Math.min(180, Number(req.body?.durationSeconds) || 45)),
        status,
        now
      );

      const created = listVideos(db, { creatorId: req.userId!, status: 'all' }, req.userId!).find(
        (v) => v.id === id
      );
      res.status(201).json({ video: created });
    }
  );

  app.patch('/api/videos/:id', requireAuth, requireEnabledMode('creator'), (req: AuthedRequest, res) => {
    const existing = db
      .prepare('SELECT * FROM videos WHERE id = ? AND creator_id = ?')
      .get(String(req.params.id), req.userId!) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Video not found or you do not have permission to edit it.' });
      return;
    }

    const title = sanitizeText(req.body?.title, 120) || String(existing.title);
    const description = sanitizeText(req.body?.description, 600) || String(existing.description);
    const status = req.body?.status === 'draft' || req.body?.status === 'published'
      ? req.body.status
      : String(existing.status);

    db.prepare('UPDATE videos SET title = ?, description = ?, status = ? WHERE id = ?').run(
      title,
      description,
      status,
      String(req.params.id)
    );

    const row = db
      .prepare(
        `SELECT v.*, u.display_name AS creator_name, u.username AS creator_username
         FROM videos v JOIN users u ON u.id = v.creator_id WHERE v.id = ?`
      )
      .get(String(req.params.id)) as Record<string, unknown>;

    res.json({ video: mapVideoRow(db, row, req.userId!) });
  });

  app.delete('/api/videos/:id', requireAuth, requireEnabledMode('creator'), (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM videos WHERE id = ? AND creator_id = ?').run(String(req.params.id), req.userId!);
    res.json({ deleted: true });
  });

  app.post('/api/videos/:id/view', (req, res) => {
    db.prepare('UPDATE videos SET views_count = views_count + 1 WHERE id = ?').run(String(req.params.id));
    res.json({ ok: true });
  });

  app.post('/api/videos/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const videoId = String(req.params.id);
    const exists = db
      .prepare('SELECT 1 FROM video_likes WHERE user_id = ? AND video_id = ?')
      .get(req.userId!, videoId);
    if (exists) {
      db.prepare('DELETE FROM video_likes WHERE user_id = ? AND video_id = ?').run(req.userId!, videoId);
      res.json({ liked: false });
    } else {
      db.prepare('INSERT INTO video_likes (user_id, video_id, created_at) VALUES (?, ?, ?)').run(
        req.userId!,
        videoId,
        new Date().toISOString()
      );
      res.json({ liked: true });
    }
  });

  app.post('/api/videos/:id/save', requireAuth, (req: AuthedRequest, res) => {
    const videoId = String(req.params.id);
    const exists = db
      .prepare('SELECT 1 FROM saved_videos WHERE user_id = ? AND video_id = ?')
      .get(req.userId!, videoId);
    if (exists) {
      db.prepare('DELETE FROM saved_videos WHERE user_id = ? AND video_id = ?').run(req.userId!, videoId);
      res.json({ saved: false });
    } else {
      db.prepare('INSERT INTO saved_videos (user_id, video_id, created_at) VALUES (?, ?, ?)').run(
        req.userId!,
        videoId,
        new Date().toISOString()
      );
      res.json({ saved: true });
    }
  });

  app.get('/api/videos/:id/comments', (req, res) => {
    const rows = db
      .prepare(
        `SELECT c.id, c.video_id, c.user_id, c.body, c.created_at,
                u.username, u.display_name
         FROM video_comments c
         JOIN users u ON u.id = c.user_id
         WHERE c.video_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(String(req.params.id)) as Array<Record<string, unknown>>;

    res.json({
      comments: rows.map((r) => ({
        id: String(r.id),
        videoId: String(r.video_id),
        userId: String(r.user_id),
        username: String(r.username),
        displayName: String(r.display_name),
        body: String(r.body),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/videos/:id/comments', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const body = sanitizeText(req.body?.body, 400);
    if (body.length < 1) {
      res.status(400).json({ error: 'Comment cannot be empty.' });
      return;
    }
    const id = `cmt_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO video_comments (id, video_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(id, String(req.params.id), req.userId!, body, now);

    const user = getFullUserById(db, req.userId!)!;
    res.status(201).json({
      comment: {
        id,
        videoId: String(req.params.id),
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        body,
        createdAt: now,
      },
    });
  });

  app.get('/api/creator/analytics', requireAuth, requireEnabledMode('creator'), (req: AuthedRequest, res) => {
    res.json({ analytics: getCreatorAnalytics(db, req.userId!) });
  });

  // Freelancing Projects & Applications
  app.get('/api/projects', (req, res) => {
    const viewerId = getBearerUserId(req);
    const projects = listProjects(
      db,
      {
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        clientId: typeof req.query.clientId === 'string' ? req.query.clientId : undefined,
      },
      viewerId
    );
    res.json({ projects });
  });

  app.post('/api/projects', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const title = sanitizeText(req.body?.title, 120);
    const description = sanitizeText(req.body?.description, 1500);
    const category = sanitizeText(req.body?.category, 60);
    const timeline = sanitizeText(req.body?.timeline, 60) || '2 weeks';
    const budgetType = req.body?.budgetType === 'hourly' ? 'hourly' : 'fixed';
    const budgetMin = Math.max(10, Number(req.body?.budgetMin) || 100);
    const budgetMax = Math.max(budgetMin, Number(req.body?.budgetMax) || budgetMin);

    if (title.length < 5 || description.length < 15) {
      res.status(400).json({ error: 'Please provide a descriptive title and project requirements.' });
      return;
    }
    if (!(PROJECT_CATEGORIES as readonly string[]).includes(category)) {
      res.status(400).json({ error: 'Invalid project category.' });
      return;
    }

    const requiredSkills = Array.isArray(req.body?.requiredSkills)
      ? (req.body.requiredSkills as unknown[]).map((s) => sanitizeText(s, 40)).filter(Boolean)
      : [];

    const id = `proj_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO projects (
        id, client_id, title, description, category, required_skills,
        budget_type, budget_min, budget_max, timeline, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    ).run(
      id,
      req.userId!,
      title,
      description,
      category,
      JSON.stringify(requiredSkills),
      budgetType,
      budgetMin,
      budgetMax,
      timeline,
      now
    );

    const project = listProjects(db, { clientId: req.userId! }, req.userId!).find((p) => p.id === id);
    res.status(201).json({ project });
  });

  app.patch('/api/projects/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const status = req.body?.status;
    if (!['open', 'in_progress', 'completed', 'closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid project status.' });
      return;
    }
    const existing = db
      .prepare('SELECT id FROM projects WHERE id = ? AND client_id = ?')
      .get(String(req.params.id), req.userId!);
    if (!existing) {
      res.status(404).json({ error: 'Project not found or unauthorized.' });
      return;
    }
    db.prepare('UPDATE projects SET status = ? WHERE id = ?').run(status, String(req.params.id));
    res.json({ ok: true });
  });

  app.post(
    '/api/projects/:id/apply',
    requireAuth,
    requireEnabledMode('freelance'),
    writeLimiter,
    (req: AuthedRequest, res) => {
      const project = db
        .prepare('SELECT * FROM projects WHERE id = ?')
        .get(String(req.params.id)) as Record<string, unknown> | undefined;
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      if (String(project.client_id) === req.userId) {
        res.status(400).json({ error: 'You cannot apply to your own project listing.' });
        return;
      }

      const coverLetter = sanitizeText(req.body?.coverLetter, 1500);
      const proposedRate = Math.max(10, Number(req.body?.proposedRate) || 100);
      const estimatedDuration = sanitizeText(req.body?.estimatedDuration, 60) || '2 weeks';
      if (coverLetter.length < 15) {
        res.status(400).json({ error: 'Please write a brief cover letter (at least 15 characters).' });
        return;
      }

      const duplicate = db
        .prepare('SELECT id FROM applications WHERE project_id = ? AND freelancer_id = ?')
        .get(String(req.params.id), req.userId!);
      if (duplicate) {
        res.status(409).json({ error: 'You have already applied to this project.' });
        return;
      }

      const id = `app_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO applications (
          id, project_id, freelancer_id, cover_letter, proposed_rate, estimated_duration, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
      ).run(id, String(req.params.id), req.userId!, coverLetter, proposedRate, estimatedDuration, now);

      db.prepare(
        'INSERT INTO notifications (id, user_id, title, body, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
      ).run(
        `notif_${crypto.randomBytes(6).toString('hex')}`,
        String(project.client_id),
        'New Project Application',
        `A freelancer applied to "${String(project.title)}".`,
        now
      );

      res.status(201).json({ applicationId: id });
    }
  );

  app.get('/api/applications/mine', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT a.*, p.title AS project_title, p.category AS project_category, p.client_id,
                u.display_name AS freelancer_name, u.username AS freelancer_username,
                fp.headline AS freelancer_headline, fp.skills AS freelancer_skills
         FROM applications a
         JOIN projects p ON p.id = a.project_id
         JOIN users u ON u.id = a.freelancer_id
         LEFT JOIN freelance_profiles fp ON fp.user_id = a.freelancer_id
         WHERE a.freelancer_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(req.userId!) as Array<Record<string, unknown>>;

    res.json({ applications: rows.map(mapApplicationRow) });
  });

  app.get('/api/projects/:id/applications', requireAuth, (req: AuthedRequest, res) => {
    const project = db
      .prepare('SELECT client_id FROM projects WHERE id = ?')
      .get(String(req.params.id)) as { client_id: string } | undefined;
    if (!project || project.client_id !== req.userId) {
      res.status(403).json({ error: 'Only the project owner can view applications.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT a.*, p.title AS project_title, p.category AS project_category, p.client_id,
                u.display_name AS freelancer_name, u.username AS freelancer_username,
                fp.headline AS freelancer_headline, fp.skills AS freelancer_skills
         FROM applications a
         JOIN projects p ON p.id = a.project_id
         JOIN users u ON u.id = a.freelancer_id
         LEFT JOIN freelance_profiles fp ON fp.user_id = a.freelancer_id
         WHERE a.project_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(String(req.params.id)) as Array<Record<string, unknown>>;

    res.json({ applications: rows.map(mapApplicationRow) });
  });

  app.patch('/api/applications/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const status = req.body?.status;
    if (!['pending', 'shortlisted', 'accepted', 'declined'].includes(status)) {
      res.status(400).json({ error: 'Invalid application status.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT a.id, p.client_id, p.id AS project_id
         FROM applications a JOIN projects p ON p.id = a.project_id
         WHERE a.id = ?`
      )
      .get(String(req.params.id)) as { id: string; client_id: string; project_id: string } | undefined;

    if (!row || row.client_id !== req.userId) {
      res.status(403).json({ error: 'Only the project client can update application status.' });
      return;
    }

    db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, String(req.params.id));
    if (status === 'accepted') {
      db.prepare("UPDATE projects SET status = 'in_progress' WHERE id = ?").run(row.project_id);
    }
    res.json({ ok: true });
  });

  app.get('/api/applications/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const appRow = db
      .prepare(
        `SELECT a.freelancer_id, p.client_id
         FROM applications a JOIN projects p ON p.id = a.project_id
         WHERE a.id = ?`
      )
      .get(String(req.params.id)) as { freelancer_id: string; client_id: string } | undefined;

    if (!appRow || (appRow.freelancer_id !== req.userId && appRow.client_id !== req.userId)) {
      res.status(403).json({ error: 'Unauthorized to view this conversation.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT m.id, m.application_id, m.sender_id, m.body, m.created_at, u.display_name AS sender_name
         FROM work_messages m JOIN users u ON u.id = m.sender_id
         WHERE m.application_id = ?
         ORDER BY m.created_at ASC`
      )
      .all(String(req.params.id)) as Array<Record<string, unknown>>;

    res.json({
      messages: rows.map((r) => ({
        id: String(r.id),
        applicationId: String(r.application_id),
        senderId: String(r.sender_id),
        senderName: String(r.sender_name),
        body: String(r.body),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/applications/:id/messages', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const appRow = db
      .prepare(
        `SELECT a.freelancer_id, p.client_id
         FROM applications a JOIN projects p ON p.id = a.project_id
         WHERE a.id = ?`
      )
      .get(String(req.params.id)) as { freelancer_id: string; client_id: string } | undefined;

    if (!appRow || (appRow.freelancer_id !== req.userId && appRow.client_id !== req.userId)) {
      res.status(403).json({ error: 'Unauthorized to message in this thread.' });
      return;
    }

    const body = sanitizeText(req.body?.body, 1000);
    if (!body) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const id = `msg_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO work_messages (id, application_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(id, String(req.params.id), req.userId!, body, now);

    const user = getFullUserById(db, req.userId!)!;
    res.status(201).json({
      message: {
        id,
        applicationId: String(req.params.id),
        senderId: user.id,
        senderName: user.displayName,
        body,
        createdAt: now,
      },
    });
  });

  // Direct Social & Professional Messaging (Friends & Professional channels)
  app.get('/api/users/directory', requireAuth, (req: AuthedRequest, res) => {
    const search = sanitizeText(req.query.search, 80).toLowerCase();
    const rows = db
      .prepare('SELECT id FROM users WHERE id != ? ORDER BY created_at DESC')
      .all(req.userId!) as Array<{ id: string }>;

    const users = rows
      .map((r) => getFullUserById(db, r.id, req.userId))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .filter((u) => {
        if (!search) return true;
        return (
          u.displayName.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          u.freelanceProfile.headline.toLowerCase().includes(search)
        );
      });

    res.json({ users });
  });

  app.get('/api/messages/social', requireAuth, (req: AuthedRequest, res) => {
    const peerId = sanitizeText(req.query.peerId, 80);
    const channel = req.query.channel === 'professional' ? 'professional' : 'friend';
    if (!peerId) {
      res.status(400).json({ error: 'peerId is required.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT m.*, u.display_name AS sender_name
         FROM social_messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.channel = ?
           AND ((m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?))
         ORDER BY m.created_at ASC`
      )
      .all(channel, req.userId!, peerId, peerId, req.userId!) as Array<Record<string, unknown>>;

    res.json({
      messages: rows.map((r) => ({
        id: String(r.id),
        senderId: String(r.sender_id),
        senderName: String(r.sender_name),
        recipientId: String(r.recipient_id),
        channel: String(r.channel),
        body: String(r.body),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/messages/social', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const recipientId = sanitizeText(req.body?.recipientId, 80);
    const channel = req.body?.channel === 'professional' ? 'professional' : 'friend';
    const body = sanitizeText(req.body?.body, 1000);

    if (!recipientId || recipientId === req.userId) {
      res.status(400).json({ error: 'Valid recipientId is required.' });
      return;
    }
    if (!body) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const id = `smsg_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO social_messages (id, sender_id, recipient_id, channel, body, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, req.userId!, recipientId, channel, body, now);

    const user = getFullUserById(db, req.userId!)!;
    res.status(201).json({
      message: {
        id,
        senderId: user.id,
        senderName: user.displayName,
        recipientId,
        channel,
        body,
        createdAt: now,
      },
    });
  });

  // Safety & Content Reporting
  app.post('/api/reports', requireAuth, writeLimiter, (req: AuthedRequest, res) => {
    const targetType = req.body?.targetType;
    const targetId = sanitizeText(req.body?.targetId, 80);
    const reason = sanitizeText(req.body?.reason, 120);
    const details = sanitizeText(req.body?.details, 500);

    if (!['video', 'project', 'user'].includes(targetType) || !targetId || !reason) {
      res.status(400).json({ error: 'Valid target type, target ID, and reason are required.' });
      return;
    }

    const id = `rep_${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(
      `INSERT INTO content_reports (id, reporter_id, target_type, target_id, reason, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, req.userId!, targetType, targetId, reason, details, new Date().toISOString());

    res.status(201).json({ reportId: id, message: 'Report logged for moderation review.' });
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20')
      .all(req.userId!) as Array<Record<string, unknown>>;
    res.json({
      notifications: rows.map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        title: String(r.title),
        body: String(r.body),
        read: Boolean(r.is_read),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.userId!);
    res.json({ ok: true });
  });

  // Aurora AI Assistant Proxy
  app.post('/api/ai/assist', writeLimiter, async (req, res) => {
    const body = req.body as AuroraAIRequest;
    const prompt = sanitizeText(body?.prompt, 1000);
    if (!body?.task) {
      res.status(400).json({ error: 'AI task type is required.' });
      return;
    }

    const result = await generateAuroraAIResponse({
      task: body.task,
      prompt,
      context: body.context,
    });
    res.json(result);
  });

  return app;
}

// Start standalone server only when executed directly
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  const port = Number(process.env.PORT) || 4000;
  const db = createDatabase();
  const app = createApp(db);
  app.listen(port, () => {
    console.log(`[Aurora API] Listening on http://localhost:${port}`);
  });
}
