/**
 * @file src/modules/profile/ProfilePage.tsx
 * @description Instagram-style Profile with Personal (Photos/Posts & Saves),
 *              Freelancing (Works, Contributions & Coming Soon), Creator Info, and Mode Management.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Check,
  Clock,
  Eye,
  GitCommitHorizontal,
  Grid,
  Heart,
  LogOut,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  User,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/apiClient';
import { PROJECT_CATEGORIES, VIDEO_CATEGORIES, VISUAL_PALETTES } from '../../constants/aurora';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { ReelCard } from '../discovery/ReelCard';
import { FormField, INPUT_CLASSES } from '../../components/forms/FormField';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatters';
import type {
  AppMode,
  FreelanceProject,
  ProjectApplication,
  ProjectCategory,
  VideoCategory,
  VideoItem,
} from '../../types';

function modeToProfileTab(mode?: AppMode): 'overview' | 'creator' | 'freelance' {
  if (mode === 'freelance') return 'freelance';
  if (mode === 'creator') return 'creator';
  return 'overview';
}

export function ProfilePage() {
  const { user, enableMode, switchMode, updateProfile, refreshUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'creator' | 'freelance' | 'settings'>(() =>
    modeToProfileTab(user?.activeMode)
  );
  const [personalSubTab, setPersonalSubTab] = useState<'photos' | 'saves' | 'edit'>('photos');

  useEffect(() => {
    setTab(modeToProfileTab(user?.activeMode));
  }, [user?.activeMode]);

  const [myPosts, setMyPosts] = useState<VideoItem[]>([]);
  const [savedVideos, setSavedVideos] = useState<VideoItem[]>([]);
  const [myContributions, setMyContributions] = useState<ProjectApplication[]>([]);
  const [myClientWorks, setMyClientWorks] = useState<FreelanceProject[]>([]);
  const [previewReel, setPreviewReel] = useState<VideoItem | null>(null);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [interests, setInterests] = useState<VideoCategory[]>(user?.interests || []);

  const [tagline, setTagline] = useState(user?.creatorProfile.tagline || '');
  const [creatorBio, setCreatorBio] = useState(user?.creatorProfile.creatorBio || '');
  const [primaryCategory, setPrimaryCategory] = useState<VideoCategory>(
    user?.creatorProfile.primaryCategory || 'Technology'
  );

  const [headline, setHeadline] = useState(user?.freelanceProfile.headline || '');
  const [skillsRaw, setSkillsRaw] = useState(user?.freelanceProfile.skills.join(', ') || '');
  const [expYears, setExpYears] = useState(String(user?.freelanceProfile.experienceYears || 0));
  const [expSummary, setExpSummary] = useState(user?.freelanceProfile.experienceSummary || '');
  const [rateMin, setRateMin] = useState(String(user?.freelanceProfile.hourlyRateMin || 25));
  const [rateMax, setRateMax] = useState(String(user?.freelanceProfile.hourlyRateMax || 75));
  const [availability, setAvailability] = useState(
    user?.freelanceProfile.availability || 'available'
  );

  const [portTitle, setPortTitle] = useState('');
  const [portCategory, setPortCategory] = useState<ProjectCategory>('Web development');
  const [portSummary, setPortSummary] = useState('');
  const [portLink, setPortLink] = useState('');

  const [showActivity, setShowActivity] = useState(
    user?.privacySettings.showActivityStatus ?? true
  );
  const [allowMessages, setAllowMessages] = useState(
    user?.privacySettings.allowClientMessages ?? true
  );
  const [publicSaved, setPublicSaved] = useState(
    user?.privacySettings.publicSavedList ?? false
  );

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setBio(user.bio);
    setInterests(user.interests);
    setTagline(user.creatorProfile.tagline);
    setCreatorBio(user.creatorProfile.creatorBio);
    setPrimaryCategory(user.creatorProfile.primaryCategory);
    setHeadline(user.freelanceProfile.headline);
    setSkillsRaw(user.freelanceProfile.skills.join(', '));
    setExpYears(String(user.freelanceProfile.experienceYears));
    setExpSummary(user.freelanceProfile.experienceSummary);
    setRateMin(String(user.freelanceProfile.hourlyRateMin));
    setRateMax(String(user.freelanceProfile.hourlyRateMax));
    setAvailability(user.freelanceProfile.availability);
    setShowActivity(user.privacySettings.showActivityStatus);
    setAllowMessages(user.privacySettings.allowClientMessages);
    setPublicSaved(user.privacySettings.publicSavedList);

    Promise.all([
      apiRequest<{ videos: VideoItem[] }>(`/api/videos?creatorId=${user.id}&status=published`),
      apiRequest<{ videos: VideoItem[] }>('/api/videos?savedOnly=true'),
      apiRequest<{ applications: ProjectApplication[] }>('/api/applications/mine'),
      apiRequest<{ projects: FreelanceProject[] }>(`/api/projects?clientId=${user.id}`),
    ])
      .then(([postsRes, savesRes, appsRes, projRes]) => {
        setMyPosts(postsRes.videos);
        setSavedVideos(savesRes.videos);
        setMyContributions(appsRes.applications);
        setMyClientWorks(projRes.projects);
      })
      .catch(() => {});
  }, [user]);

  if (!user) return null;

  const handleModeAction = async (mode: AppMode) => {
    try {
      if (!user.enabledModes.includes(mode)) {
        await enableMode(mode, true);
        showToast(
          `Activated ${mode} mode! Your User ID, followers, and saved videos are preserved.`,
          'success'
        );
      } else {
        await switchMode(mode);
        showToast(`Switched active mode to ${mode}.`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mode update failed.', 'error');
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({ displayName, bio, interests });
      showToast('Personal profile saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleSaveCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        creatorProfile: { tagline, creatorBio, primaryCategory },
      });
      showToast('Creator profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleSaveFreelance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        freelanceProfile: {
          headline,
          skills: skillsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          experienceYears: Number(expYears) || 0,
          experienceSummary: expSummary,
          hourlyRateMin: Number(rateMin) || 25,
          hourlyRateMax: Number(rateMax) || 75,
          availability,
        },
      });
      showToast('Freelance profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/profile/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          title: portTitle,
          category: portCategory,
          summary: portSummary,
          linkUrl: portLink,
        }),
      });
      setPortTitle('');
      setPortSummary('');
      setPortLink('');
      await refreshUser();
      showToast('Work added to portfolio.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add portfolio item.', 'error');
    }
  };

  const handleDeletePortfolio = async (id: string) => {
    try {
      await apiRequest(`/api/profile/portfolio/${id}`, { method: 'DELETE' });
      await refreshUser();
      showToast('Portfolio item removed.', 'info');
    } catch {
      showToast('Failed to remove item.', 'error');
    }
  };

  const handleSavePrivacy = async () => {
    try {
      await updateProfile({
        privacySettings: {
          showActivityStatus: showActivity,
          allowClientMessages: allowMessages,
          publicSavedList: publicSaved,
        },
      });
      showToast('Privacy preferences saved.', 'success');
    } catch {
      showToast('Failed to save settings.', 'error');
    }
  };

  const renderMediaGrid = (items: VideoItem[], emptyTitle: string, emptyDesc: string) => {
    if (items.length === 0) {
      return (
        <Card className="py-10 text-center space-y-3">
          <p className="text-sm font-bold">{emptyTitle}</p>
          <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] max-w-md mx-auto">{emptyDesc}</p>
          <div className="pt-1">
            <Link to="/reels">
              <Button size="sm" variant="outline">
                Explore Reels
              </Button>
            </Link>
          </div>
        </Card>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const grad =
            VISUAL_PALETTES.find((p) => p.id === item.palette)?.gradient ||
            'from-[#231F1B] via-[#3A2E28] to-[#171411]';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreviewReel(item)}
              className="text-left rounded-2xl overflow-hidden border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1] dark:bg-[#1D1A17] aurora-glow-hover cursor-pointer flex flex-col"
            >
              <div
                className={`h-36 w-full bg-gradient-to-br ${grad} p-3.5 text-white flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="indigo">{item.category}</Badge>
                  <Badge tone={item.sourceType === 'uploaded' ? 'emerald' : 'amber'}>
                    {item.sourceType === 'uploaded' ? 'UPLOAD' : 'DEMO'}
                  </Badge>
                </div>
                <h4 className="font-display font-bold text-sm line-clamp-2">{item.title}</h4>
              </div>
              <div className="p-3 flex items-center justify-between text-xs text-[#5C5549] dark:text-[#B7B09E]">
                <span className="truncate font-semibold text-[#1F1B16] dark:text-[#EBE2CC]">
                  @{item.creatorUsername}
                </span>
                <span className="flex items-center gap-2.5 shrink-0">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {formatCompactNumber(item.viewsCount)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-pink-500" /> {item.likesCount}
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Instagram-inspired Profile Header with Glowing Ring */}
      <Card padding="lg" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-20 h-20 rounded-full aurora-glow-ring p-[3px] shrink-0">
            <div
              className="w-full h-full rounded-full flex items-center justify-center text-white font-display font-extrabold text-2xl"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.displayName.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold">{user.displayName}</h1>
              <Badge tone="indigo">Active: {user.activeMode}</Badge>
            </div>
            <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] mt-0.5">
              @{user.username} · Unified ID: <code className="font-mono">{user.id}</code>
            </p>
            <p className="text-sm text-[#5C5549] dark:text-[#B7B09E] mt-2 max-w-xl">{user.bio}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 text-center shrink-0">
          <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-3 py-2.5">
            <div className="font-display font-extrabold text-lg">{myPosts.length}</div>
            <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Posts</div>
          </div>
          <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-3 py-2.5">
            <div className="font-display font-extrabold text-lg">{user.followersCount}</div>
            <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Followers</div>
          </div>
          <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-3 py-2.5">
            <div className="font-display font-extrabold text-lg">{user.followingCount}</div>
            <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Following</div>
          </div>
          <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-3 py-2.5">
            <div className="font-display font-extrabold text-lg">{savedVideos.length}</div>
            <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Saves</div>
          </div>
        </div>
      </Card>

      {/* Mode Management Card */}
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-500" />
            Unified Mode Management
          </h2>
          <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
            Initial onboarding: <strong className="capitalize">{user.initialSelection.replace('_', ' + ')}</strong>. Switch modes anytime—activating Freelance Mode also switches Messages to Work automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                mode: 'personal',
                title: 'Personal Mode',
                desc: 'Insta-style photos, reels discovery, saves & friend DMs.',
                icon: User,
              },
              {
                mode: 'creator',
                title: 'Creator Mode',
                desc: 'Upload videos, manage drafts, and track analytics.',
                icon: Video,
              },
              {
                mode: 'freelance',
                title: 'Freelance Mode',
                desc: 'Showcase works, contributions, portfolio & project bids.',
                icon: Briefcase,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const enabled = user.enabledModes.includes(item.mode);
            const active = user.activeMode === item.mode;
            return (
              <div
                key={item.mode}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  active
                    ? 'border-pink-500 bg-[#EBE2CC] dark:bg-[#24201C] shadow-[0_8px_22px_-10px_rgba(236,72,153,0.3)]'
                    : 'border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/50 dark:bg-[#141210]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-display font-bold text-sm">
                      <Icon className="w-4 h-4 text-pink-500" />
                      {item.title}
                    </span>
                    {active ? (
                      <Badge tone="indigo">Active</Badge>
                    ) : enabled ? (
                      <Badge tone="emerald">
                        <Check className="w-3 h-3" />
                        Enabled
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Locked</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] mt-1.5">{item.desc}</p>
                </div>

                <Button
                  size="sm"
                  variant={active ? 'outline' : item.mode === 'freelance' ? 'secondary' : 'primary'}
                  disabled={active}
                  onClick={() => void handleModeAction(item.mode)}
                >
                  {active
                    ? 'Currently Active'
                    : enabled
                      ? `Switch to ${item.title}`
                      : `Activate ${item.title}`}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Profile Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/80 dark:bg-[#24201C] p-1 w-fit">
        {[
          { id: 'overview', label: 'Personal (Photos & Saves)' },
          { id: 'freelance', label: 'Freelancing (Works & Contributions)' },
          { id: 'creator', label: 'Creator Info' },
          { id: 'settings', label: 'Settings & Privacy' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === t.id ? 'aurora-glow-btn text-white' : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PERSONAL — PHOTOS/POSTS & SAVES + PROFILE EDIT */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/70 dark:bg-[#24201C] p-1">
              <button
                type="button"
                onClick={() => setPersonalSubTab('photos')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  personalSubTab === 'photos'
                    ? 'aurora-glow-btn text-white'
                    : 'text-[#5C5549] dark:text-[#B7B09E]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                Photos &amp; Posts ({myPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setPersonalSubTab('saves')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  personalSubTab === 'saves'
                    ? 'aurora-glow-btn text-white'
                    : 'text-[#5C5549] dark:text-[#B7B09E]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saves ({savedVideos.length})
              </button>
              <button
                type="button"
                onClick={() => setPersonalSubTab('edit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  personalSubTab === 'edit'
                    ? 'aurora-glow-btn text-white'
                    : 'text-[#5C5549] dark:text-[#B7B09E]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Edit Personal Info
              </button>
            </div>

            <Link to="/create">
              <Button size="sm" variant="outline">
                <Plus className="w-3.5 h-3.5" />
                Add Photo / Reel
              </Button>
            </Link>
          </div>

          {personalSubTab === 'photos' &&
            renderMediaGrid(
              myPosts,
              'No photos or posts published yet',
              'Use the Creator button at the top to upload a video/post and showcase it on your Personal grid.'
            )}

          {personalSubTab === 'saves' &&
            renderMediaGrid(
              savedVideos,
              'No saved items yet',
              'Tap the Bookmark button on any reel in Home or Reels to save it here.'
            )}

          {personalSubTab === 'edit' && (
            <Card padding="lg" className="max-w-2xl">
              <h3 className="font-display font-bold text-base mb-4">Personal Information</h3>
              <form onSubmit={handleSavePersonal} className="space-y-4">
                <FormField label="Display Name">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={INPUT_CLASSES}
                  />
                </FormField>
                <FormField label="Bio">
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className={INPUT_CLASSES}
                  />
                </FormField>
                <div className="space-y-2">
                  <span className="text-xs font-semibold">Discovery Interests</span>
                  <div className="flex flex-wrap gap-1.5">
                    {VIDEO_CATEGORIES.map((cat) => {
                      const active = interests.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setInterests((prev) =>
                              prev.includes(cat)
                                ? prev.length > 1
                                  ? prev.filter((c) => c !== cat)
                                  : prev
                                : [...prev, cat]
                            )
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer ${
                            active
                              ? 'aurora-glow-btn text-white border-transparent'
                              : 'bg-[#EBE2CC] dark:bg-[#141210] border-[#B7B09E] dark:border-[#3D362E]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Button type="submit">Save Personal Profile</Button>
              </form>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: FREELANCING — WORKS, CONTRIBUTIONS & COMING SOON */}
      {tab === 'freelance' && (
        <div className="space-y-6">
          {!user.enabledModes.includes('freelance') ? (
            <Card padding="lg" className="space-y-3">
              <p className="text-sm text-[#5C5549] dark:text-[#B7B09E]">
                Freelance Mode is not enabled yet. Activate it to display your works, contributions, skills, and portfolio.
              </p>
              <Button variant="secondary" onClick={() => void handleModeAction('freelance')}>
                Activate Freelance Mode
              </Button>
            </Card>
          ) : (
            <>
              {/* Works & Contributions Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Portfolio Works */}
                <Card padding="lg" className="lg:col-span-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-emerald-500" />
                      My Works &amp; Portfolio ({user.freelanceProfile.portfolio.length})
                    </h3>
                    <Badge tone="emerald">
                      ${user.freelanceProfile.hourlyRateMin}–${user.freelanceProfile.hourlyRateMax}/hr
                    </Badge>
                  </div>

                  <div className="space-y-2.5">
                    {user.freelanceProfile.portfolio.length === 0 ? (
                      <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                        No works added yet. Add a project sample below to showcase your work.
                      </p>
                    ) : (
                      user.freelanceProfile.portfolio.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/75 dark:bg-[#141210] p-3 flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-sm">{item.title}</div>
                            <Badge tone="emerald" className="my-1">
                              {item.category}
                            </Badge>
                            <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                              {item.summary}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeletePortfolio(item.id)}
                            aria-label="Delete portfolio item"
                            className="text-[#5C5549] hover:text-rose-600 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={handleAddPortfolio}
                    className="space-y-3 border-t border-[#B7B09E] dark:border-[#3D362E] pt-4"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E]">
                      Add Completed Work
                    </div>
                    <FormField label="Work Title">
                      <input
                        type="text"
                        required
                        value={portTitle}
                        onChange={(e) => setPortTitle(e.target.value)}
                        placeholder="e.g., E-Commerce Checkout Redesign"
                        className={INPUT_CLASSES}
                      />
                    </FormField>
                    <FormField label="Category">
                      <select
                        value={portCategory}
                        onChange={(e) => setPortCategory(e.target.value as ProjectCategory)}
                        className={INPUT_CLASSES}
                      >
                        {PROJECT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </FormField>
                    <FormField label="Outcome Summary">
                      <textarea
                        rows={2}
                        required
                        value={portSummary}
                        onChange={(e) => setPortSummary(e.target.value)}
                        className={INPUT_CLASSES}
                      />
                    </FormField>
                    <FormField label="External URL (optional)">
                      <input
                        type="url"
                        value={portLink}
                        onChange={(e) => setPortLink(e.target.value)}
                        placeholder="https://..."
                        className={INPUT_CLASSES}
                      />
                    </FormField>
                    <Button type="submit" size="sm" variant="secondary">
                      <Plus className="w-3.5 h-3.5" />
                      Add Work to Portfolio
                    </Button>
                  </form>
                </Card>

                {/* Right: Contributions, Client Briefs & Coming Soon */}
                <div className="lg:col-span-6 space-y-5">
                  <Card padding="lg" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-base flex items-center gap-2">
                        <GitCommitHorizontal className="w-4 h-4 text-pink-500" />
                        Contributions &amp; Active Work ({myContributions.length + myClientWorks.length})
                      </h3>
                      <Link to="/messages">
                        <Button size="sm" variant="outline">
                          Open Work Hub
                        </Button>
                      </Link>
                    </div>

                    {myContributions.length === 0 && myClientWorks.length === 0 ? (
                      <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                        No project contributions yet. Apply to briefs or post a project in Work.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {myContributions.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/75 dark:bg-[#141210] p-3 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-sm truncate">{app.projectTitle}</div>
                              <div className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                                Contributor Proposal · ${app.proposedRate} ·{' '}
                                {formatRelativeTime(app.createdAt)}
                              </div>
                            </div>
                            <Badge
                              tone={
                                app.status === 'accepted'
                                  ? 'emerald'
                                  : app.status === 'shortlisted'
                                    ? 'sky'
                                    : 'amber'
                              }
                            >
                              {app.status}
                            </Badge>
                          </div>
                        ))}

                        {myClientWorks.map((proj) => (
                          <div
                            key={proj.id}
                            className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/75 dark:bg-[#141210] p-3 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-sm truncate">{proj.title}</div>
                              <div className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                                Client Listing · {proj.applicationsCount} applicant(s)
                              </div>
                            </div>
                            <Badge tone="indigo">{proj.status}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>

                  {/* Coming Soon Roadmap Card */}
                  <Card padding="lg" className="border-dashed space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-400" />
                      <h3 className="font-display font-bold text-sm">
                        Coming Soon in Freelancing
                      </h3>
                      <Badge tone="amber">Roadmap</Badge>
                    </div>
                    <ul className="text-xs text-[#5C5549] dark:text-[#B7B09E] space-y-1.5 list-disc pl-4">
                      <li>Verified client reviews &amp; completion ratings</li>
                      <li>Milestone escrow ledger &amp; verified creator payouts</li>
                      <li>Skill verification badges &amp; team collaborations</li>
                    </ul>
                  </Card>

                  {/* Seller Profile Settings */}
                  <Card padding="lg">
                    <h3 className="font-display font-bold text-base mb-4">
                      Professional Seller Details
                    </h3>
                    <form onSubmit={handleSaveFreelance} className="space-y-4">
                      <FormField label="Gig Headline">
                        <input
                          type="text"
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                          className={INPUT_CLASSES}
                        />
                      </FormField>
                      <FormField label="Skills (comma separated)">
                        <input
                          type="text"
                          value={skillsRaw}
                          onChange={(e) => setSkillsRaw(e.target.value)}
                          className={INPUT_CLASSES}
                        />
                      </FormField>
                      <div className="grid grid-cols-3 gap-3">
                        <FormField label="Experience (yrs)">
                          <input
                            type="number"
                            min={0}
                            value={expYears}
                            onChange={(e) => setExpYears(e.target.value)}
                            className={INPUT_CLASSES}
                          />
                        </FormField>
                        <FormField label="Min $/hr">
                          <input
                            type="number"
                            min={5}
                            value={rateMin}
                            onChange={(e) => setRateMin(e.target.value)}
                            className={INPUT_CLASSES}
                          />
                        </FormField>
                        <FormField label="Max $/hr">
                          <input
                            type="number"
                            min={5}
                            value={rateMax}
                            onChange={(e) => setRateMax(e.target.value)}
                            className={INPUT_CLASSES}
                          />
                        </FormField>
                      </div>
                      <FormField label="Availability">
                        <select
                          value={availability}
                          onChange={(e) =>
                            setAvailability(e.target.value as 'available' | 'busy' | 'open_to_offers')
                          }
                          className={INPUT_CLASSES}
                        >
                          <option value="available">Available</option>
                          <option value="open_to_offers">Open to Offers</option>
                          <option value="busy">Busy</option>
                        </select>
                      </FormField>
                      <FormField label="Experience Summary">
                        <textarea
                          rows={2}
                          value={expSummary}
                          onChange={(e) => setExpSummary(e.target.value)}
                          className={INPUT_CLASSES}
                        />
                      </FormField>
                      <Button type="submit" variant="secondary">
                        Save Seller Details
                      </Button>
                    </form>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: CREATOR INFO */}
      {tab === 'creator' && (
        <Card padding="lg" className="max-w-2xl">
          {!user.enabledModes.includes('creator') ? (
            <div className="space-y-3">
              <p className="text-sm text-[#5C5549] dark:text-[#B7B09E]">
                Creator Mode is not enabled yet on this account.
              </p>
              <Button onClick={() => void handleModeAction('creator')}>
                Activate Creator Mode
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSaveCreator} className="space-y-4">
              <h3 className="font-display font-bold text-base">Creator Identity</h3>
              <FormField label="Creator Tagline">
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g., 60-Second Architecture Explainers"
                  className={INPUT_CLASSES}
                />
              </FormField>
              <FormField label="Creator Bio">
                <textarea
                  rows={3}
                  value={creatorBio}
                  onChange={(e) => setCreatorBio(e.target.value)}
                  className={INPUT_CLASSES}
                />
              </FormField>
              <FormField label="Primary Content Category">
                <select
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value as VideoCategory)}
                  className={INPUT_CLASSES}
                >
                  {VIDEO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
              <Button type="submit">Save Creator Profile</Button>
            </form>
          )}
        </Card>
      )}

      {/* TAB 4: SETTINGS & PRIVACY */}
      {tab === 'settings' && (
        <Card padding="lg" className="max-w-2xl space-y-6">
          <div>
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-pink-500" />
              Privacy &amp; Appearance Settings
            </h3>
          </div>

          <div className="space-y-3">
            <span className="block text-xs font-semibold">Color Theme</span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={theme === 'dark' ? 'primary' : 'outline'}
                onClick={() => setTheme('dark')}
              >
                Dark Espresso &amp; Glow (Default)
              </Button>
              <Button
                size="sm"
                variant={theme === 'light' ? 'primary' : 'outline'}
                onClick={() => setTheme('light')}
              >
                Warm Ivory &amp; Glow (#EBE2CC)
              </Button>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#B7B09E] dark:border-[#3D362E]">
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>Show activity status to followers</span>
              <input
                type="checkbox"
                checked={showActivity}
                onChange={(e) => setShowActivity(e.target.checked)}
                className="w-4 h-4 accent-pink-600"
              />
            </label>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>Allow client messages on Aurora Work</span>
              <input
                type="checkbox"
                checked={allowMessages}
                onChange={(e) => setAllowMessages(e.target.checked)}
                className="w-4 h-4 accent-pink-600"
              />
            </label>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>Make saved videos list public</span>
              <input
                type="checkbox"
                checked={publicSaved}
                onChange={(e) => setPublicSaved(e.target.checked)}
                className="w-4 h-4 accent-pink-600"
              />
            </label>
            <Button size="sm" onClick={() => void handleSavePrivacy()}>
              Save Privacy Preferences
            </Button>
          </div>

          <div className="pt-4 border-t border-[#B7B09E] dark:border-[#3D362E] flex items-center justify-between">
            <div className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
              Signed in as <strong>{user.email}</strong>
            </div>
            <Button variant="danger" size="sm" onClick={logout}>
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </Card>
      )}

      {/* Preview Modal for Personal Photos/Posts & Saves */}
      <Modal
        isOpen={Boolean(previewReel)}
        onClose={() => setPreviewReel(null)}
        title={previewReel?.title || 'Post Preview'}
        maxWidthClass="max-w-4xl"
      >
        {previewReel && (
          <ReelCard
            video={previewReel}
            onUpdated={(updated) => {
              setPreviewReel(updated);
              setMyPosts((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
              setSavedVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
            }}
          />
        )}
      </Modal>
    </div>
  );
}
