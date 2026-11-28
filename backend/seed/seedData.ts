/**
 * @file backend/seed/seedData.ts
 * @description Seeds realistic demonstration users, reels, freelance projects, and applications on first run.
 *
 * 1. What this file does:
 *    Populates the SQLite database only when the `users` table is empty so the MVP is immediately explorable.
 * 2. Why this file exists:
 *    Gives evaluators and students pre-built accounts for all 4 onboarding types, reels across all 8 categories,
 *    and freelance listings across all 7 project categories — all clearly marked as demonstration data.
 * 3. Dependencies: `node:sqlite`, `backend/security.ts`.
 * 4. Used by: `backend/db.ts`.
 */

import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../security';

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const now = new Date().toISOString();
  const demoPasswordHash = hashPassword('AuroraDemo123!');

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, email, username, display_name, password_hash, bio, avatar_color,
      initial_selection, enabled_modes, active_mode, interests, privacy_settings, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCreator = db.prepare(`
    INSERT INTO creator_profiles (user_id, tagline, creator_bio, primary_category)
    VALUES (?, ?, ?, ?)
  `);

  const insertFreelance = db.prepare(`
    INSERT INTO freelance_profiles (
      user_id, headline, skills, experience_years, experience_summary,
      hourly_rate_min, hourly_rate_max, availability
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPortfolio = db.prepare(`
    INSERT INTO portfolio_items (id, user_id, title, category, summary, link_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // 1. Maya Chen — Content Creator + Freelancer
  insertUser.run(
    'user_maya',
    'maya@aurora.demo',
    'maya.chen',
    'Maya Chen',
    demoPasswordHash,
    'Product designer & visual systems educator sharing bite-sized design engineering reels.',
    '#6366F1',
    'creator_freelancer',
    JSON.stringify(['personal', 'creator', 'freelance']),
    'creator',
    JSON.stringify(['Technology', 'Creativity', 'Study']),
    JSON.stringify({ showActivityStatus: true, allowClientMessages: true, publicSavedList: true }),
    now
  );
  insertCreator.run(
    'user_maya',
    'Design Systems & Motion Clarity',
    'Weekly breakdowns on responsive interfaces, accessible typography, and creative tooling.',
    'Creativity'
  );
  insertFreelance.run(
    'user_maya',
    'Senior UI/UX & Design Systems Specialist',
    JSON.stringify(['UI/UX design', 'Figma', 'React', 'Tailwind CSS', 'Design Systems']),
    5,
    'Led design system architecture for 4 SaaS products and mentored early-stage founders on accessible mobile-first interfaces.',
    55,
    95,
    'available'
  );
  insertPortfolio.run(
    'port_maya_1',
    'user_maya',
    'Polaris Design System Revamp',
    'UI/UX design',
    'Unified 48 web & mobile components with WCAG AA contrast tokens.',
    'https://example.com/polaris-case-study',
    now
  );

  // 2. Alex Rivera — Content Creator
  insertUser.run(
    'user_alex',
    'alex@aurora.demo',
    'alex.rivera',
    'Alex Rivera',
    demoPasswordHash,
    'Science communicator & aerospace enthusiast breaking down complex physics in under 60 seconds.',
    '#0EA5E9',
    'creator',
    JSON.stringify(['personal', 'creator']),
    'creator',
    JSON.stringify(['Science', 'Technology', 'Study']),
    JSON.stringify({ showActivityStatus: true, allowClientMessages: false, publicSavedList: false }),
    now
  );
  insertCreator.run(
    'user_alex',
    '60-Second Science & Tech',
    'Visual explainers on orbital mechanics, clean energy, and study techniques.',
    'Science'
  );
  insertFreelance.run(
    'user_alex',
    'Technical Scriptwriter',
    JSON.stringify(['Content writing', 'Science Communication']),
    3,
    'Writes concise educational scripts for STEM creators.',
    35,
    60,
    'open_to_offers'
  );

  // 3. Sam Okafor — Freelancer
  insertUser.run(
    'user_sam',
    'sam@aurora.demo',
    'sam.okafor',
    'Sam Okafor',
    demoPasswordHash,
    'Full-stack TypeScript engineer & video workflow builder.',
    '#8B5CF6',
    'freelancer',
    JSON.stringify(['personal', 'freelance']),
    'freelance',
    JSON.stringify(['Technology', 'Sports', 'Motivation']),
    JSON.stringify({ showActivityStatus: true, allowClientMessages: true, publicSavedList: false }),
    now
  );
  insertCreator.run(
    'user_sam',
    'Engineering & Focus',
    'Notes on software architecture and endurance training.',
    'Technology'
  );
  insertFreelance.run(
    'user_sam',
    'Full-Stack React & Node.js Engineer',
    JSON.stringify(['Web development', 'Software development', 'TypeScript', 'React', 'PostgreSQL']),
    6,
    'Built scalable APIs, creator dashboards, and collaborative web applications for startups.',
    60,
    110,
    'available'
  );
  insertPortfolio.run(
    'port_sam_1',
    'user_sam',
    'Creator Analytics Pipeline',
    'Software development',
    'Real-time event ingestion and cohort dashboard built with TypeScript and SQLite/Postgres.',
    'https://example.com/analytics-pipeline',
    now
  );

  // 4. Jordan Lee — Casual User
  insertUser.run(
    'user_jordan',
    'jordan@aurora.demo',
    'jordan.lee',
    'Jordan Lee',
    demoPasswordHash,
    'Using Aurora for intentional 15-minute study & quick-break sessions.',
    '#10B981',
    'casual',
    JSON.stringify(['personal']),
    'personal',
    JSON.stringify(['Study', 'Quick Break', 'Motivation']),
    JSON.stringify({ showActivityStatus: false, allowClientMessages: false, publicSavedList: false }),
    now
  );
  insertCreator.run('user_jordan', '', '', 'Study');
  insertFreelance.run('user_jordan', '', '[]', 0, '', 25, 50, 'open_to_offers');

  // Demonstration Reels across all 8 required categories
  const insertVideo = db.prepare(`
    INSERT INTO videos (
      id, creator_id, title, description, category, tags, source_type,
      video_url, mime_type, file_size_bytes, palette, duration_seconds, status, views_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'demo', '', '', 0, ?, ?, 'published', ?, ?)
  `);

  const demoReels = [
    ['vid_1', 'user_alex', 'Spaced Repetition in 45 Seconds', 'Demonstration explainer: How active recall intervals double retention before exams.', 'Study', ['study', 'memory', 'learning'], 'navy', 45, 1840],
    ['vid_2', 'user_maya', 'Micro-Interactions Without Visual Noise', 'Demonstration reel: Using subtle easing and contrast hierarchy instead of heavy neon glows.', 'Creativity', ['design', 'uiux', 'motion'], 'violet', 52, 2410],
    ['vid_3', 'user_alex', 'How Webb Sees Infrared Galaxies', 'Demonstration breakdown: Redshift explained with a simple wavelength analogy.', 'Science', ['space', 'astronomy', 'physics'], 'cyan', 58, 3190],
    ['vid_4', 'user_maya', 'TypeScript Discriminated Unions Made Simple', 'Demonstration coding tip: Eliminate impossible UI states with tagged union types.', 'Technology', ['typescript', 'architecture', 'code'], 'navy', 48, 2950],
    ['vid_5', 'user_alex', '2-Minute Box Breathing Reset', 'Demonstration quick break: Lower cognitive load between deep work blocks.', 'Quick Break', ['mindfulness', 'reset', 'focus'], 'emerald', 60, 1420],
    ['vid_6', 'user_sam', 'Morning Mobility for Desk Builders', 'Demonstration routine: Three 15-second shoulder and thoracic openers.', 'Sports', ['mobility', 'fitness', 'posture'], 'amber', 45, 1180],
    ['vid_7', 'user_maya', 'Shipping Imperfect Milestones Weekly', 'Demonstration reflection: Why consistent small releases outperform endless polish.', 'Motivation', ['consistency', 'creators', 'mindset'], 'violet', 40, 1980],
    ['vid_8', 'user_alex', 'Foley Sound Design with Everyday Objects', 'Demonstration behind-the-scenes: Creating sci-fi ambience from kitchen glassware.', 'Entertainment', ['audio', 'sounddesign', 'film'], 'cyan', 55, 2670],
  ] as const;

  for (const r of demoReels) {
    insertVideo.run(r[0], r[1], r[2], r[3], r[4], JSON.stringify(r[5]), r[6], r[7], r[8], now);
  }

  // Seed a draft for Maya so Creator workspace shows both Drafts and Published
  db.prepare(`
    INSERT INTO videos (
      id, creator_id, title, description, category, tags, source_type,
      video_url, mime_type, file_size_bytes, palette, duration_seconds, status, views_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'demo', '', '', 0, ?, ?, 'draft', 0, ?)
  `).run(
    'vid_draft_1',
    'user_maya',
    'Accessible Color Contrast Checklist (Draft)',
    'Draft notes covering WCAG AA ratios for dark navy and light slate surfaces.',
    'Creativity',
    JSON.stringify(['accessibility', 'design', 'draft']),
    'navy',
    50,
    now
  );

  // Seed follows, likes, saves, comments
  db.prepare('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').run('user_jordan', 'user_maya', now);
  db.prepare('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').run('user_jordan', 'user_alex', now);
  db.prepare('INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').run('user_sam', 'user_maya', now);

  db.prepare('INSERT INTO video_likes (user_id, video_id, created_at) VALUES (?, ?, ?)').run('user_jordan', 'vid_1', now);
  db.prepare('INSERT INTO video_likes (user_id, video_id, created_at) VALUES (?, ?, ?)').run('user_jordan', 'vid_2', now);
  db.prepare('INSERT INTO saved_videos (user_id, video_id, created_at) VALUES (?, ?, ?)').run('user_jordan', 'vid_1', now);
  db.prepare('INSERT INTO saved_videos (user_id, video_id, created_at) VALUES (?, ?, ?)').run('user_maya', 'vid_3', now);

  db.prepare('INSERT INTO video_comments (id, video_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run(
    'cmt_1',
    'vid_1',
    'user_jordan',
    'The 45-second format is super easy to revisit during study breaks.',
    now
  );

  // Seed Freelance Projects across categories
  const insertProject = db.prepare(`
    INSERT INTO projects (
      id, client_id, title, description, category, required_skills,
      budget_type, budget_min, budget_max, timeline, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
  `);

  insertProject.run(
    'proj_1',
    'user_alex',
    'Interactive Science Explainer Micro-Site',
    'Looking for a frontend developer to build an accessible single-page visual explainer for our upcoming astronomy video series.',
    'Web development',
    JSON.stringify(['React', 'TypeScript', 'Tailwind CSS']),
    'fixed',
    800,
    1400,
    '2 weeks',
    now
  );

  insertProject.run(
    'proj_2',
    'user_maya',
    'Short-Form Documentary Editing (4 Episodes)',
    'Need a thoughtful video editor to cut 4 vertical educational reels (45–60s each) with clean captions and subtle motion graphics.',
    'Video editing',
    JSON.stringify(['Video editing', 'Motion Graphics', 'Subtitles']),
    'fixed',
    600,
    950,
    '10 days',
    now
  );

  insertProject.run(
    'proj_3',
    'user_alex',
    'Creator Media Kit & Brand Identity',
    'Designing a clean visual kit, slide deck template, and thumbnail grid system for a STEM creator channel.',
    'Graphic design',
    JSON.stringify(['Graphic design', 'Brand Identity', 'Figma']),
    'fixed',
    450,
    750,
    '1 week',
    now
  );

  insertProject.run(
    'proj_4',
    'user_sam',
    'SaaS Onboarding UX Audit & Redesign',
    'Review our 4-step user onboarding flow and deliver annotated Figma prototypes for desktop and mobile.',
    'UI/UX design',
    JSON.stringify(['UI/UX design', 'Figma', 'User Research']),
    'hourly',
    55,
    85,
    '3 weeks',
    now
  );

  insertProject.run(
    'proj_5',
    'user_maya',
    'Technical Documentation & Tutorials Writer',
    'Write 5 beginner-friendly guides explaining API authentication and modular React state patterns.',
    'Content writing',
    JSON.stringify(['Content writing', 'Technical Writing', 'React']),
    'fixed',
    500,
    800,
    '2 weeks',
    now
  );

  // Seed one sample application + message thread
  db.prepare(`
    INSERT INTO applications (
      id, project_id, freelancer_id, cover_letter, proposed_rate, estimated_duration, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'shortlisted', ?)
  `).run(
    'app_1',
    'proj_1',
    'user_sam',
    'I have built similar interactive STEM visualizations in React + TypeScript and can deliver a responsive prototype within 5 days.',
    1100,
    '12 days',
    now
  );

  db.prepare(`
    INSERT INTO work_messages (id, application_id, sender_id, body, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    'msg_1',
    'app_1',
    'user_alex',
    'Thanks Sam! Your analytics pipeline portfolio piece looks very relevant. Are you available for a quick scope check?',
    now
  );
}
