/**
 * @file src/services/demoRuntimeStore.ts
 * @description Browser-local demonstration runtime store used automatically when Aurora is hosted
 *              on static-only platforms (e.g., GitHub Pages) without a running Express backend.
 */

import { ONBOARDING_OPTIONS } from '../constants/aurora';
import type {
  AppMode,
  AuroraAIRequest,
  AuroraAIResponse,
  CreatorAnalyticsSummary,
  FreelanceProject,
  OnboardingChoice,
  ProjectApplication,
  ProjectCategory,
  SocialMessage,
  UserAccount,
  VideoCategory,
  VideoComment,
  VideoItem,
  VisualPalette,
  WorkMessage,
} from '../types';

const STORE_KEY = 'aurora_static_demo_store_v1';

interface DemoStoreState {
  users: Array<UserAccount & { passwordDemo: string }>;
  videos: VideoItem[];
  comments: VideoComment[];
  likes: Array<{ userId: string; videoId: string }>;
  saves: Array<{ userId: string; videoId: string }>;
  follows: Array<{ followerId: string; followingId: string }>;
  projects: FreelanceProject[];
  applications: ProjectApplication[];
  workMessages: WorkMessage[];
  socialMessages: SocialMessage[];
}

function createInitialState(): DemoStoreState {
  const now = new Date().toISOString();
  const users: Array<UserAccount & { passwordDemo: string }> = [
    {
      id: 'user_maya',
      email: 'maya@aurora.demo',
      username: 'maya.chen',
      displayName: 'Maya Chen',
      passwordDemo: 'AuroraDemo123!',
      bio: 'Product designer & visual systems educator sharing bite-sized design engineering reels.',
      avatarColor: '#6366F1',
      initialSelection: 'creator_freelancer',
      enabledModes: ['personal', 'creator', 'freelance'],
      activeMode: 'creator',
      interests: ['Technology', 'Creativity', 'Study'],
      privacySettings: { showActivityStatus: true, allowClientMessages: true, publicSavedList: true },
      followersCount: 2,
      followingCount: 0,
      savedCount: 1,
      creatorProfile: {
        tagline: 'Design Systems & Motion Clarity',
        creatorBio: 'Weekly breakdowns on responsive interfaces, accessible typography, and creative tooling.',
        primaryCategory: 'Creativity',
      },
      freelanceProfile: {
        headline: 'Senior UI/UX & Design Systems Specialist',
        skills: ['UI/UX design', 'Figma', 'React', 'Tailwind CSS', 'Design Systems'],
        experienceYears: 5,
        experienceSummary: 'Led design system architecture for 4 SaaS products and accessible mobile-first UIs.',
        hourlyRateMin: 55,
        hourlyRateMax: 95,
        availability: 'available',
        portfolio: [
          {
            id: 'port_maya_1',
            title: 'Polaris Design System Revamp',
            category: 'UI/UX design',
            summary: 'Unified 48 web & mobile components with WCAG AA contrast tokens.',
            linkUrl: 'https://example.com/polaris-case-study',
            createdAt: now,
          },
        ],
      },
      createdAt: now,
    },
    {
      id: 'user_alex',
      email: 'alex@aurora.demo',
      username: 'alex.rivera',
      displayName: 'Alex Rivera',
      passwordDemo: 'AuroraDemo123!',
      bio: 'Science communicator & aerospace enthusiast breaking down physics in under 60 seconds.',
      avatarColor: '#0EA5E9',
      initialSelection: 'creator',
      enabledModes: ['personal', 'creator'],
      activeMode: 'creator',
      interests: ['Science', 'Technology', 'Study'],
      privacySettings: { showActivityStatus: true, allowClientMessages: false, publicSavedList: false },
      followersCount: 1,
      followingCount: 0,
      savedCount: 0,
      creatorProfile: {
        tagline: '60-Second Science & Tech',
        creatorBio: 'Visual explainers on orbital mechanics, clean energy, and study techniques.',
        primaryCategory: 'Science',
      },
      freelanceProfile: {
        headline: 'Technical Scriptwriter',
        skills: ['Content writing', 'Science Communication'],
        experienceYears: 3,
        experienceSummary: 'Writes concise educational scripts for STEM creators.',
        hourlyRateMin: 35,
        hourlyRateMax: 60,
        availability: 'open_to_offers',
        portfolio: [],
      },
      createdAt: now,
    },
    {
      id: 'user_sam',
      email: 'sam@aurora.demo',
      username: 'sam.okafor',
      displayName: 'Sam Okafor',
      passwordDemo: 'AuroraDemo123!',
      bio: 'Full-stack TypeScript engineer & video workflow builder.',
      avatarColor: '#8B5CF6',
      initialSelection: 'freelancer',
      enabledModes: ['personal', 'freelance'],
      activeMode: 'freelance',
      interests: ['Technology', 'Sports', 'Motivation'],
      privacySettings: { showActivityStatus: true, allowClientMessages: true, publicSavedList: false },
      followersCount: 0,
      followingCount: 1,
      savedCount: 0,
      creatorProfile: { tagline: '', creatorBio: '', primaryCategory: 'Technology' },
      freelanceProfile: {
        headline: 'Full-Stack React & Node.js Engineer',
        skills: ['Web development', 'Software development', 'TypeScript', 'React', 'PostgreSQL'],
        experienceYears: 6,
        experienceSummary: 'Built scalable APIs, creator dashboards, and collaborative web applications.',
        hourlyRateMin: 60,
        hourlyRateMax: 110,
        availability: 'available',
        portfolio: [
          {
            id: 'port_sam_1',
            title: 'Creator Analytics Pipeline',
            category: 'Software development',
            summary: 'Real-time event ingestion and cohort dashboard built with TypeScript and SQLite.',
            linkUrl: 'https://example.com/analytics-pipeline',
            createdAt: now,
          },
        ],
      },
      createdAt: now,
    },
    {
      id: 'user_jordan',
      email: 'jordan@aurora.demo',
      username: 'jordan.lee',
      displayName: 'Jordan Lee',
      passwordDemo: 'AuroraDemo123!',
      bio: 'Using Aurora for intentional 15-minute study & quick-break sessions.',
      avatarColor: '#10B981',
      initialSelection: 'casual',
      enabledModes: ['personal'],
      activeMode: 'personal',
      interests: ['Study', 'Quick Break', 'Motivation'],
      privacySettings: { showActivityStatus: false, allowClientMessages: false, publicSavedList: false },
      followersCount: 0,
      followingCount: 2,
      savedCount: 1,
      creatorProfile: { tagline: '', creatorBio: '', primaryCategory: 'Study' },
      freelanceProfile: {
        headline: '',
        skills: [],
        experienceYears: 0,
        experienceSummary: '',
        hourlyRateMin: 25,
        hourlyRateMax: 50,
        availability: 'open_to_offers',
        portfolio: [],
      },
      createdAt: now,
    },
  ];

  const makeVideo = (
    id: string,
    creatorId: string,
    creatorName: string,
    creatorUsername: string,
    title: string,
    description: string,
    category: VideoCategory,
    tags: string[],
    palette: VisualPalette,
    durationSeconds: number,
    viewsCount: number,
    status: 'published' | 'draft' = 'published'
  ): VideoItem => ({
    id,
    creatorId,
    creatorName,
    creatorUsername,
    title,
    description,
    category,
    tags,
    sourceType: 'demo',
    palette,
    durationSeconds,
    status,
    viewsCount,
    likesCount: id === 'vid_1' || id === 'vid_2' ? 1 : 0,
    commentsCount: id === 'vid_1' ? 1 : 0,
    savesCount: id === 'vid_1' || id === 'vid_3' ? 1 : 0,
    isLiked: false,
    isSaved: false,
    isFollowingCreator: false,
    createdAt: now,
  });

  const videos: VideoItem[] = [
    makeVideo('vid_1', 'user_alex', 'Alex Rivera', 'alex.rivera', 'Spaced Repetition in 45 Seconds', 'Demonstration explainer: How active recall intervals double retention before exams.', 'Study', ['study', 'memory', 'learning'], 'navy', 45, 1840),
    makeVideo('vid_2', 'user_maya', 'Maya Chen', 'maya.chen', 'Micro-Interactions Without Visual Noise', 'Demonstration reel: Using subtle easing and contrast hierarchy instead of heavy neon glows.', 'Creativity', ['design', 'uiux', 'motion'], 'violet', 52, 2410),
    makeVideo('vid_3', 'user_alex', 'Alex Rivera', 'alex.rivera', 'How Webb Sees Infrared Galaxies', 'Demonstration breakdown: Redshift explained with a simple wavelength analogy.', 'Science', ['space', 'astronomy', 'physics'], 'cyan', 58, 3190),
    makeVideo('vid_4', 'user_maya', 'Maya Chen', 'maya.chen', 'TypeScript Discriminated Unions Made Simple', 'Demonstration coding tip: Eliminate impossible UI states with tagged union types.', 'Technology', ['typescript', 'architecture', 'code'], 'navy', 48, 2950),
    makeVideo('vid_5', 'user_alex', 'Alex Rivera', 'alex.rivera', '2-Minute Box Breathing Reset', 'Demonstration quick break: Lower cognitive load between deep work blocks.', 'Quick Break', ['mindfulness', 'reset', 'focus'], 'emerald', 60, 1420),
    makeVideo('vid_6', 'user_sam', 'Sam Okafor', 'sam.okafor', 'Morning Mobility for Desk Builders', 'Demonstration routine: Three 15-second shoulder and thoracic openers.', 'Sports', ['mobility', 'fitness', 'posture'], 'amber', 45, 1180),
    makeVideo('vid_7', 'user_maya', 'Maya Chen', 'maya.chen', 'Shipping Imperfect Milestones Weekly', 'Demonstration reflection: Why consistent small releases outperform endless polish.', 'Motivation', ['consistency', 'creators', 'mindset'], 'violet', 40, 1980),
    makeVideo('vid_8', 'user_alex', 'Alex Rivera', 'alex.rivera', 'Foley Sound Design with Everyday Objects', 'Demonstration behind-the-scenes: Creating sci-fi ambience from kitchen glassware.', 'Entertainment', ['audio', 'sounddesign', 'film'], 'cyan', 55, 2670),
    makeVideo('vid_draft_1', 'user_maya', 'Maya Chen', 'maya.chen', 'Accessible Color Contrast Checklist (Draft)', 'Draft notes covering WCAG AA ratios for dark and light surfaces.', 'Creativity', ['accessibility', 'design', 'draft'], 'navy', 50, 0, 'draft'),
  ];

  const projects: FreelanceProject[] = [
    {
      id: 'proj_1',
      clientId: 'user_alex',
      clientName: 'Alex Rivera',
      clientUsername: 'alex.rivera',
      title: 'Interactive Science Explainer Micro-Site',
      description: 'Looking for a frontend developer to build an accessible single-page visual explainer for our astronomy series.',
      category: 'Web development',
      requiredSkills: ['React', 'TypeScript', 'Tailwind CSS'],
      budgetType: 'fixed',
      budgetMin: 800,
      budgetMax: 1400,
      timeline: '2 weeks',
      status: 'open',
      applicationsCount: 1,
      createdAt: now,
    },
    {
      id: 'proj_2',
      clientId: 'user_maya',
      clientName: 'Maya Chen',
      clientUsername: 'maya.chen',
      title: 'Short-Form Documentary Editing (4 Episodes)',
      description: 'Need a thoughtful video editor to cut 4 vertical educational reels (45–60s each) with clean captions.',
      category: 'Video editing',
      requiredSkills: ['Video editing', 'Motion Graphics', 'Subtitles'],
      budgetType: 'fixed',
      budgetMin: 600,
      budgetMax: 950,
      timeline: '10 days',
      status: 'open',
      applicationsCount: 0,
      createdAt: now,
    },
    {
      id: 'proj_3',
      clientId: 'user_alex',
      clientName: 'Alex Rivera',
      clientUsername: 'alex.rivera',
      title: 'Creator Media Kit & Brand Identity',
      description: 'Designing a clean visual kit, slide deck template, and thumbnail grid system for a STEM creator channel.',
      category: 'Graphic design',
      requiredSkills: ['Graphic design', 'Brand Identity', 'Figma'],
      budgetType: 'fixed',
      budgetMin: 450,
      budgetMax: 750,
      timeline: '1 week',
      status: 'open',
      applicationsCount: 0,
      createdAt: now,
    },
    {
      id: 'proj_4',
      clientId: 'user_sam',
      clientName: 'Sam Okafor',
      clientUsername: 'sam.okafor',
      title: 'SaaS Onboarding UX Audit & Redesign',
      description: 'Review our 4-step user onboarding flow and deliver annotated Figma prototypes for desktop and mobile.',
      category: 'UI/UX design',
      requiredSkills: ['UI/UX design', 'Figma', 'User Research'],
      budgetType: 'hourly',
      budgetMin: 55,
      budgetMax: 85,
      timeline: '3 weeks',
      status: 'open',
      applicationsCount: 0,
      createdAt: now,
    },
  ];

  const applications: ProjectApplication[] = [
    {
      id: 'app_1',
      projectId: 'proj_1',
      projectTitle: 'Interactive Science Explainer Micro-Site',
      projectCategory: 'Web development',
      clientId: 'user_alex',
      freelancerId: 'user_sam',
      freelancerName: 'Sam Okafor',
      freelancerUsername: 'sam.okafor',
      freelancerHeadline: 'Full-Stack React & Node.js Engineer',
      freelancerSkills: ['Web development', 'React', 'TypeScript'],
      coverLetter: 'I have built similar interactive STEM visualizations in React + TypeScript and can deliver within 12 days.',
      proposedRate: 1100,
      estimatedDuration: '12 days',
      status: 'shortlisted',
      createdAt: now,
    },
  ];

  return {
    users,
    videos,
    comments: [
      {
        id: 'cmt_1',
        videoId: 'vid_1',
        userId: 'user_jordan',
        username: 'jordan.lee',
        displayName: 'Jordan Lee',
        body: 'The 45-second format is super easy to revisit during study breaks.',
        createdAt: now,
      },
    ],
    likes: [
      { userId: 'user_jordan', videoId: 'vid_1' },
      { userId: 'user_jordan', videoId: 'vid_2' },
    ],
    saves: [
      { userId: 'user_jordan', videoId: 'vid_1' },
      { userId: 'user_maya', videoId: 'vid_3' },
    ],
    follows: [
      { followerId: 'user_jordan', followingId: 'user_maya' },
      { followerId: 'user_jordan', followingId: 'user_alex' },
      { followerId: 'user_sam', followingId: 'user_maya' },
    ],
    projects,
    applications,
    workMessages: [
      {
        id: 'msg_1',
        applicationId: 'app_1',
        senderId: 'user_alex',
        senderName: 'Alex Rivera',
        body: 'Thanks Sam! Your analytics pipeline portfolio piece looks very relevant.',
        createdAt: now,
      },
    ],
    socialMessages: [],
  };
}

function loadState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as DemoStoreState;
  } catch {
    // Ignore parse error
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state: DemoStoreState): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function hydrateUser(state: DemoStoreState, u: UserAccount, viewerId?: string): UserAccount {
  const followersCount = state.follows.filter((f) => f.followingId === u.id).length;
  const followingCount = state.follows.filter((f) => f.followerId === u.id).length;
  const savedCount = state.saves.filter((s) => s.userId === u.id).length;
  const isFollowing = viewerId
    ? state.follows.some((f) => f.followerId === viewerId && f.followingId === u.id)
    : false;
  const clean = { ...u } as UserAccount & { passwordDemo?: string };
  delete clean.passwordDemo;
  return { ...clean, followersCount, followingCount, savedCount, isFollowing };
}

function hydrateVideo(state: DemoStoreState, v: VideoItem, viewerId?: string): VideoItem {
  return {
    ...v,
    likesCount: state.likes.filter((l) => l.videoId === v.id).length,
    savesCount: state.saves.filter((s) => s.videoId === v.id).length,
    commentsCount: state.comments.filter((c) => c.videoId === v.id).length,
    isLiked: viewerId ? state.likes.some((l) => l.userId === viewerId && l.videoId === v.id) : false,
    isSaved: viewerId ? state.saves.some((s) => s.userId === viewerId && s.videoId === v.id) : false,
    isFollowingCreator: viewerId
      ? state.follows.some((f) => f.followerId === viewerId && f.followingId === v.creatorId)
      : false,
  };
}

function parseBody(body: BodyInit | null | undefined): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (body instanceof FormData) {
    const out: Record<string, unknown> = {};
    body.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }
  return {};
}

export async function handleDemoApiRequest<T>(
  endpoint: string,
  options: RequestInit,
  token: string | null
): Promise<T> {
  const state = loadState();
  const method = (options.method || 'GET').toUpperCase();
  const [pathOnly, queryString] = endpoint.split('?');
  const params = new URLSearchParams(queryString || '');
  const body = parseBody(options.body);
  const viewerId = token?.startsWith('demo_tok_') ? token.replace('demo_tok_', '') : undefined;

  if (pathOnly === '/api/health') {
    return { status: 'ok', service: 'aurora-static-demo', timestamp: new Date().toISOString() } as T;
  }

  if (pathOnly === '/api/users/demo-accounts') {
    return {
      accounts: state.users
        .filter((u) => u.email.endsWith('@aurora.demo'))
        .map((u) => ({
          id: u.id,
          email: u.email,
          username: u.username,
          displayName: u.displayName,
          initialSelection: u.initialSelection,
          enabledModes: u.enabledModes,
          activeMode: u.activeMode,
        })),
    } as T;
  }

  if (pathOnly === '/api/auth/login' && method === 'POST') {
    const emailOrUser = String(body.email || '').trim().toLowerCase();
    const pwd = String(body.password || '');
    const found = state.users.find(
      (u) => (u.email.toLowerCase() === emailOrUser || u.username.toLowerCase() === emailOrUser) && u.passwordDemo === pwd
    );
    if (!found) throw new Error('Invalid credentials.');
    return { token: `demo_tok_${found.id}`, user: hydrateUser(state, found, found.id) } as T;
  }

  if (pathOnly === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const username = String(body.username || '').trim().toLowerCase();
    const displayName = String(body.displayName || '').trim();
    const password = String(body.password || '');
    const initialSelection = (body.initialSelection as OnboardingChoice) || 'casual';
    if (state.users.some((u) => u.email === email || u.username === username)) {
      throw new Error('An account with this email or username already exists.');
    }
    const meta = ONBOARDING_OPTIONS.find((o) => o.id === initialSelection) || ONBOARDING_OPTIONS[0];
    const id = `usr_${Date.now()}`;
    const newUser: UserAccount & { passwordDemo: string } = {
      id,
      email,
      username,
      displayName,
      passwordDemo: password,
      bio: String(body.bio || ''),
      avatarColor: '#6366F1',
      initialSelection: meta.id,
      enabledModes: [...meta.defaultModes],
      activeMode: meta.defaultActiveMode,
      interests: Array.isArray(body.interests) ? (body.interests as VideoCategory[]) : ['Technology', 'Study'],
      privacySettings: { showActivityStatus: true, allowClientMessages: true, publicSavedList: false },
      followersCount: 0,
      followingCount: 0,
      savedCount: 0,
      creatorProfile: { tagline: '', creatorBio: '', primaryCategory: 'Technology' },
      freelanceProfile: {
        headline: String(body.headline || ''),
        skills: Array.isArray(body.skills) ? (body.skills as string[]) : [],
        experienceYears: 0,
        experienceSummary: '',
        hourlyRateMin: 30,
        hourlyRateMax: 70,
        availability: 'available',
        portfolio: [],
      },
      createdAt: new Date().toISOString(),
    };
    state.users.push(newUser);
    saveState(state);
    return { token: `demo_tok_${id}`, user: hydrateUser(state, newUser, id) } as T;
  }

  if (pathOnly === '/api/auth/me') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Session expired.');
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly === '/api/profile/modes/enable' && method === 'POST') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const mode = body.mode as AppMode;
    if (!me.enabledModes.includes(mode)) me.enabledModes.push(mode);
    if (body.switchNow) me.activeMode = mode;
    saveState(state);
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly === '/api/profile/modes/switch' && method === 'POST') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const mode = body.mode as AppMode;
    if (!me.enabledModes.includes(mode)) throw new Error(`Mode ${mode} is not enabled yet.`);
    me.activeMode = mode;
    saveState(state);
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly === '/api/profile/me' && method === 'PATCH') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    if (typeof body.displayName === 'string') me.displayName = body.displayName;
    if (typeof body.bio === 'string') me.bio = body.bio;
    if (Array.isArray(body.interests)) me.interests = body.interests as VideoCategory[];
    if (body.privacySettings) me.privacySettings = body.privacySettings as UserAccount['privacySettings'];
    if (body.creatorProfile) me.creatorProfile = { ...me.creatorProfile, ...(body.creatorProfile as object) };
    if (body.freelanceProfile) me.freelanceProfile = { ...me.freelanceProfile, ...(body.freelanceProfile as object) };
    saveState(state);
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly === '/api/profile/portfolio' && method === 'POST') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    me.freelanceProfile.portfolio.unshift({
      id: `port_${Date.now()}`,
      title: String(body.title || ''),
      category: String(body.category || 'Web development') as ProjectCategory,
      summary: String(body.summary || ''),
      linkUrl: body.linkUrl ? String(body.linkUrl) : undefined,
      createdAt: new Date().toISOString(),
    });
    saveState(state);
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly.startsWith('/api/profile/portfolio/') && method === 'DELETE') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const portId = pathOnly.split('/').pop();
    me.freelanceProfile.portfolio = me.freelanceProfile.portfolio.filter((p) => p.id !== portId);
    saveState(state);
    return { user: hydrateUser(state, me, me.id) } as T;
  }

  if (pathOnly === '/api/users/directory') {
    const q = (params.get('search') || '').toLowerCase();
    return {
      users: state.users
        .filter((u) => u.id !== viewerId)
        .map((u) => hydrateUser(state, u, viewerId))
        .filter((u) => !q || u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q)),
    } as T;
  }

  if (pathOnly === '/api/users/creators') {
    const q = (params.get('search') || '').toLowerCase();
    return {
      creators: state.users
        .filter((u) => u.enabledModes.includes('creator'))
        .map((u) => hydrateUser(state, u, viewerId))
        .filter((u) => !q || u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q)),
    } as T;
  }

  if (pathOnly === '/api/users/freelancers') {
    const q = (params.get('search') || '').toLowerCase();
    return {
      freelancers: state.users
        .filter((u) => u.enabledModes.includes('freelance'))
        .map((u) => hydrateUser(state, u, viewerId))
        .filter(
          (u) =>
            !q ||
            u.displayName.toLowerCase().includes(q) ||
            u.freelanceProfile.headline.toLowerCase().includes(q) ||
            u.freelanceProfile.skills.some((s) => s.toLowerCase().includes(q))
        ),
    } as T;
  }

  if (pathOnly.endsWith('/follow') && method === 'POST') {
    const targetId = pathOnly.split('/')[3];
    const idx = state.follows.findIndex((f) => f.followerId === viewerId && f.followingId === targetId);
    if (idx >= 0) {
      state.follows.splice(idx, 1);
      saveState(state);
      return { following: false } as T;
    }
    if (viewerId) state.follows.push({ followerId: viewerId, followingId: targetId });
    saveState(state);
    return { following: true } as T;
  }

  if (pathOnly === '/api/videos' && method === 'GET') {
    const cat = params.get('category');
    const cats = params.get('categories')?.split(',').filter(Boolean);
    const search = (params.get('search') || '').toLowerCase();
    const creatorId = params.get('creatorId');
    const status = params.get('status') || 'published';
    const savedOnly = params.get('savedOnly') === 'true';

    const list = state.videos
      .filter((v) => (status === 'all' ? true : v.status === status))
      .filter((v) => (!creatorId ? true : v.creatorId === creatorId))
      .filter((v) => (!cat || cat === 'All' ? true : v.category === cat))
      .filter((v) => (!cats?.length ? true : cats.includes(v.category)))
      .filter(
        (v) =>
          !search ||
          v.title.toLowerCase().includes(search) ||
          v.description.toLowerCase().includes(search) ||
          v.creatorName.toLowerCase().includes(search)
      )
      .filter((v) => (!savedOnly || !viewerId ? true : state.saves.some((s) => s.userId === viewerId && s.videoId === v.id)))
      .map((v) => hydrateVideo(state, v, viewerId));

    return { videos: list } as T;
  }

  if (pathOnly === '/api/videos' && method === 'POST') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const file = body.videoFile instanceof File ? body.videoFile : null;
    const videoUrl = file ? URL.createObjectURL(file) : undefined;
    const created: VideoItem = {
      id: `vid_${Date.now()}`,
      creatorId: me.id,
      creatorName: me.displayName,
      creatorUsername: me.username,
      title: String(body.title || ''),
      description: String(body.description || ''),
      category: String(body.category || 'Technology') as VideoCategory,
      tags: String(body.tags || '')
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
      sourceType: file ? 'uploaded' : 'demo',
      videoUrl,
      mimeType: file?.type,
      fileSizeBytes: file?.size,
      palette: String(body.palette || 'navy') as VisualPalette,
      durationSeconds: 45,
      status: body.status === 'draft' ? 'draft' : 'published',
      viewsCount: 0,
      likesCount: 0,
      commentsCount: 0,
      savesCount: 0,
      isLiked: false,
      isSaved: false,
      isFollowingCreator: false,
      createdAt: new Date().toISOString(),
    };
    state.videos.unshift(created);
    saveState(state);
    return { video: created } as T;
  }

  if (pathOnly.startsWith('/api/videos/') && method === 'PATCH') {
    const id = pathOnly.split('/')[3];
    const vid = state.videos.find((v) => v.id === id);
    if (!vid) throw new Error('Video not found.');
    if (body.status === 'draft' || body.status === 'published') vid.status = body.status;
    saveState(state);
    return { video: hydrateVideo(state, vid, viewerId) } as T;
  }

  if (pathOnly.startsWith('/api/videos/') && method === 'DELETE') {
    const id = pathOnly.split('/')[3];
    state.videos = state.videos.filter((v) => v.id !== id);
    saveState(state);
    return { deleted: true } as T;
  }

  if (pathOnly.endsWith('/view') && method === 'POST') {
    const id = pathOnly.split('/')[3];
    const vid = state.videos.find((v) => v.id === id);
    if (vid) vid.viewsCount += 1;
    saveState(state);
    return { ok: true } as T;
  }

  if (pathOnly.endsWith('/like') && method === 'POST') {
    const videoId = pathOnly.split('/')[3];
    const idx = state.likes.findIndex((l) => l.userId === viewerId && l.videoId === videoId);
    if (idx >= 0) {
      state.likes.splice(idx, 1);
      saveState(state);
      return { liked: false } as T;
    }
    if (viewerId) state.likes.push({ userId: viewerId, videoId });
    saveState(state);
    return { liked: true } as T;
  }

  if (pathOnly.endsWith('/save') && method === 'POST') {
    const videoId = pathOnly.split('/')[3];
    const idx = state.saves.findIndex((s) => s.userId === viewerId && s.videoId === videoId);
    if (idx >= 0) {
      state.saves.splice(idx, 1);
      saveState(state);
      return { saved: false } as T;
    }
    if (viewerId) state.saves.push({ userId: viewerId, videoId });
    saveState(state);
    return { saved: true } as T;
  }

  if (pathOnly.endsWith('/comments') && method === 'GET') {
    const videoId = pathOnly.split('/')[3];
    return { comments: state.comments.filter((c) => c.videoId === videoId) } as T;
  }

  if (pathOnly.endsWith('/comments') && method === 'POST') {
    const videoId = pathOnly.split('/')[3];
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const c: VideoComment = {
      id: `cmt_${Date.now()}`,
      videoId,
      userId: me.id,
      username: me.username,
      displayName: me.displayName,
      body: String(body.body || ''),
      createdAt: new Date().toISOString(),
    };
    state.comments.unshift(c);
    saveState(state);
    return { comment: c } as T;
  }

  if (pathOnly === '/api/creator/analytics') {
    const mine = state.videos.filter((v) => v.creatorId === viewerId).map((v) => hydrateVideo(state, v, viewerId));
    const pub = mine.filter((v) => v.status === 'published');
    const totalViews = pub.reduce((s, v) => s + v.viewsCount, 0);
    const totalLikes = pub.reduce((s, v) => s + v.likesCount, 0);
    const totalSaves = pub.reduce((s, v) => s + v.savesCount, 0);
    const totalComments = pub.reduce((s, v) => s + v.commentsCount, 0);
    const analytics: CreatorAnalyticsSummary = {
      totalVideos: mine.length,
      publishedCount: pub.length,
      draftCount: mine.length - pub.length,
      totalViews,
      totalLikes,
      totalSaves,
      totalComments,
      engagementRatePercent: totalViews > 0 ? Number((((totalLikes + totalSaves + totalComments) / totalViews) * 100).toFixed(1)) : 0,
      topCategory: pub[0]?.category || 'None',
      monetizationStatus: 'disabled_mvp',
    };
    return { analytics } as T;
  }

  if (pathOnly === '/api/projects' && method === 'GET') {
    const cat = params.get('category');
    const search = (params.get('search') || '').toLowerCase();
    const clientId = params.get('clientId');
    return {
      projects: state.projects
        .filter((p) => (!cat || cat === 'All' ? true : p.category === cat))
        .filter((p) => (!clientId ? true : p.clientId === clientId))
        .filter((p) => !search || p.title.toLowerCase().includes(search) || p.description.toLowerCase().includes(search))
        .map((p) => ({
          ...p,
          applicationsCount: state.applications.filter((a) => a.projectId === p.id).length,
          hasApplied: viewerId ? state.applications.some((a) => a.projectId === p.id && a.freelancerId === viewerId) : false,
        })),
    } as T;
  }

  if (pathOnly === '/api/projects' && method === 'POST') {
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const proj: FreelanceProject = {
      id: `proj_${Date.now()}`,
      clientId: me.id,
      clientName: me.displayName,
      clientUsername: me.username,
      title: String(body.title || ''),
      description: String(body.description || ''),
      category: String(body.category || 'Web development') as ProjectCategory,
      requiredSkills: Array.isArray(body.requiredSkills) ? (body.requiredSkills as string[]) : [],
      budgetType: body.budgetType === 'hourly' ? 'hourly' : 'fixed',
      budgetMin: Number(body.budgetMin || 200),
      budgetMax: Number(body.budgetMax || 500),
      timeline: String(body.timeline || '2 weeks'),
      status: 'open',
      applicationsCount: 0,
      createdAt: new Date().toISOString(),
    };
    state.projects.unshift(proj);
    saveState(state);
    return { project: proj } as T;
  }

  if (pathOnly.endsWith('/apply') && method === 'POST') {
    const projectId = pathOnly.split('/')[3];
    const me = state.users.find((u) => u.id === viewerId);
    const proj = state.projects.find((p) => p.id === projectId);
    if (!me || !proj) throw new Error('Project or user not found.');
    const app: ProjectApplication = {
      id: `app_${Date.now()}`,
      projectId,
      projectTitle: proj.title,
      projectCategory: proj.category,
      clientId: proj.clientId,
      freelancerId: me.id,
      freelancerName: me.displayName,
      freelancerUsername: me.username,
      freelancerHeadline: me.freelanceProfile.headline,
      freelancerSkills: me.freelanceProfile.skills,
      coverLetter: String(body.coverLetter || ''),
      proposedRate: Number(body.proposedRate || proj.budgetMin),
      estimatedDuration: String(body.estimatedDuration || '2 weeks'),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    state.applications.unshift(app);
    saveState(state);
    return { applicationId: app.id } as T;
  }

  if (pathOnly === '/api/applications/mine') {
    return { applications: state.applications.filter((a) => a.freelancerId === viewerId) } as T;
  }

  if (pathOnly.endsWith('/applications')) {
    const projectId = pathOnly.split('/')[3];
    return { applications: state.applications.filter((a) => a.projectId === projectId) } as T;
  }

  if (pathOnly.startsWith('/api/applications/') && pathOnly.endsWith('/status') && method === 'PATCH') {
    const appId = pathOnly.split('/')[3];
    const app = state.applications.find((a) => a.id === appId);
    if (app) app.status = body.status as ProjectApplication['status'];
    saveState(state);
    return { ok: true } as T;
  }

  if (pathOnly.startsWith('/api/applications/') && pathOnly.endsWith('/messages')) {
    const appId = pathOnly.split('/')[3];
    if (method === 'GET') {
      return { messages: state.workMessages.filter((m) => m.applicationId === appId) } as T;
    }
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const msg: WorkMessage = {
      id: `wmsg_${Date.now()}`,
      applicationId: appId,
      senderId: me.id,
      senderName: me.displayName,
      body: String(body.body || ''),
      createdAt: new Date().toISOString(),
    };
    state.workMessages.push(msg);
    saveState(state);
    return { message: msg } as T;
  }

  if (pathOnly === '/api/messages/social') {
    if (method === 'GET') {
      const peerId = params.get('peerId') || '';
      const channel = params.get('channel') === 'professional' ? 'professional' : 'friend';
      return {
        messages: state.socialMessages.filter(
          (m) =>
            m.channel === channel &&
            ((m.senderId === viewerId && m.recipientId === peerId) ||
              (m.senderId === peerId && m.recipientId === viewerId))
        ),
      } as T;
    }
    const me = state.users.find((u) => u.id === viewerId);
    if (!me) throw new Error('Authentication required.');
    const msg: SocialMessage = {
      id: `smsg_${Date.now()}`,
      senderId: me.id,
      senderName: me.displayName,
      recipientId: String(body.recipientId || ''),
      channel: body.channel === 'professional' ? 'professional' : 'friend',
      body: String(body.body || ''),
      createdAt: new Date().toISOString(),
    };
    state.socialMessages.push(msg);
    saveState(state);
    return { message: msg } as T;
  }

  if (pathOnly === '/api/reports' && method === 'POST') {
    return { reportId: `rep_${Date.now()}`, message: 'Report logged in local demo session.' } as T;
  }

  if (pathOnly === '/api/ai/assist' && method === 'POST') {
    const req = body as unknown as AuroraAIRequest;
    const topic = String(req.prompt || 'your current focus');
    const res: AuroraAIResponse = {
      reply: `Here are structured ideas for "${topic}": focus on one clear takeaway in the first 5 seconds, show a real example, and finish with an actionable next step.`,
      providerMode: 'local-heuristic',
      modelLabel: 'Aurora Static Planner',
      disclaimer: 'Static GitHub Pages Demo Mode: Running local heuristic guidance in your browser.',
      suggestions: ['Reel Ideas', 'Captions', 'Freelance Tips'],
    };
    return res as T;
  }

  throw new Error(`Unsupported static demo route: ${method} ${pathOnly}`);
}
