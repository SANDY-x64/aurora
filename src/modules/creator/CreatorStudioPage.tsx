/**
 * @file src/modules/creator/CreatorStudioPage.tsx
 * @description Aurora Creator — Video upload, draft/published management, and creator analytics workspace.
 *
 * 1. What this file does:
 *    Provides the Creator Studio workspace inside Aurora:
 *    - Capability activation gate if Creator mode is not yet enabled on the user's account
 *    - Real multipart video upload (MP4/WebM/MOV up to 50MB) saved to backend disk storage,
 *      OR metadata-only demonstration drafts (clearly distinguished)
 *    - Drafts & Published video management (publish, unpublish, edit, delete)
 *    - Engagement analytics summary + disabled Future Monetization module placeholder
 * 2. Why this file exists:
 *    Allows casual users to grow into creators on the same account without faking uploads or earnings.
 * 3. Dependencies: `AuthContext`, `ToastContext`, `apiClient`, `auroraAiService`, `validation.ts`.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Eye,
  Film,
  Heart,
  Lock,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/apiClient';
import { askAuroraAI } from '../../services/auroraAiService';
import { VIDEO_CATEGORIES, VISUAL_PALETTES } from '../../constants/aurora';
import { validateVideoFile } from '../../utils/validation';
import { formatCompactNumber, formatFileSize, formatRelativeTime } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { FormField, INPUT_CLASSES } from '../../components/forms/FormField';
import type {
  CreatorAnalyticsSummary,
  VideoCategory,
  VideoItem,
  VisualPalette,
} from '../../types';

export function CreatorStudioPage() {
  const { user, enableMode } = useAuth();
  const { showToast } = useToast();

  const isCreatorEnabled = Boolean(user?.enabledModes.includes('creator'));

  const [tab, setTab] = useState<'upload' | 'published' | 'drafts' | 'analytics'>('upload');
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [analytics, setAnalytics] = useState<CreatorAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);

  // Upload / Draft form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Technology');
  const [tagsRaw, setTagsRaw] = useState('');
  const [palette, setPalette] = useState<VisualPalette>('navy');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiTip, setAiTip] = useState<string | null>(null);

  const loadCreatorWorkspace = useCallback(async () => {
    if (!user || !isCreatorEnabled) return;
    setLoading(true);
    try {
      const [vidRes, anaRes] = await Promise.all([
        apiRequest<{ videos: VideoItem[] }>(`/api/videos?creatorId=${user.id}&status=all`),
        apiRequest<{ analytics: CreatorAnalyticsSummary }>('/api/creator/analytics'),
      ]);
      setVideos(vidRes.videos);
      setAnalytics(anaRes.analytics);
    } catch {
      showToast('Unable to load creator studio data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, isCreatorEnabled, showToast]);

  useEffect(() => {
    void loadCreatorWorkspace();
  }, [loadCreatorWorkspace]);

  const handleActivateCreator = async () => {
    try {
      await enableMode('creator', true);
      showToast('Creator Mode activated on your existing Aurora account!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to activate Creator Mode.', 'error');
    }
  };

  if (!isCreatorEnabled) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card padding="lg" className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Video className="w-6 h-6" />
            </div>
            <div>
              <Badge tone="indigo">Creator Capability</Badge>
              <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                Activate Aurora Creator Mode
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            You do not need a separate account to publish content on Aurora. Enabling Creator Mode unlocks video uploads, draft management, and engagement analytics while keeping your User ID (<code className="text-xs">{user?.id}</code>), followers, and saved videos intact.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="font-bold text-slate-900 dark:text-white">Real Video Uploads</div>
              <p className="text-slate-500 mt-1">Upload MP4, WebM, or MOV with server validation.</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="font-bold text-slate-900 dark:text-white">Drafts & Publishing</div>
              <p className="text-slate-500 mt-1">Prepare drafts privately before publishing to feeds.</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="font-bold text-slate-900 dark:text-white">Clear Analytics</div>
              <p className="text-slate-500 mt-1">Track views, likes, saves, and engagement rate.</p>
            </div>
          </div>

          <Button size="lg" onClick={() => void handleActivateCreator()}>
            <Sparkles className="w-4 h-4" />
            Enable Creator Mode Now
          </Button>
        </Card>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    const err = validateVideoFile(selected);
    setFileError(err);
    setVideoFile(err ? null : selected);
  };

  const handleCreateVideo = async (status: 'draft' | 'published') => {
    if (title.trim().length < 3 || description.trim().length < 5) {
      showToast('Please provide a title (3+ chars) and description (5+ chars).', 'error');
      return;
    }
    const err = validateVideoFile(videoFile);
    if (err) {
      setFileError(err);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('tags', tagsRaw);
      formData.append('palette', palette);
      formData.append('status', status);
      if (videoFile) {
        formData.append('videoFile', videoFile);
      }

      await apiRequest('/api/videos', {
        method: 'POST',
        body: formData,
      });

      showToast(
        videoFile
          ? `Video uploaded to local backend storage and saved as ${status}.`
          : `Demonstration storyboard saved as ${status} (no video file attached).`,
        'success'
      );
      setTitle('');
      setDescription('');
      setTagsRaw('');
      setVideoFile(null);
      setFileError(null);
      await loadCreatorWorkspace();
      setTab(status === 'published' ? 'published' : 'drafts');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save video.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (video: VideoItem) => {
    const nextStatus = video.status === 'published' ? 'draft' : 'published';
    try {
      await apiRequest(`/api/videos/${video.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(
        nextStatus === 'published' ? 'Draft published to Aurora Discover!' : 'Moved back to drafts.',
        'success'
      );
      await loadCreatorWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    try {
      await apiRequest(`/api/videos/${videoId}`, { method: 'DELETE' });
      showToast('Video removed.', 'info');
      await loadCreatorWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleSuggestCaptions = async () => {
    try {
      const res = await askAuroraAI({
        task: 'suggest_captions',
        prompt: title || description || category,
        context: { activeMode: 'creator', interests: user?.interests },
      });
      setAiTip(`${res.reply}\n\n(${res.disclaimer})`);
    } catch {
      showToast('Could not reach Aurora AI.', 'error');
    }
  };

  const publishedVideos = videos.filter((v) => v.status === 'published');
  const draftVideos = videos.filter((v) => v.status === 'draft');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="indigo">Aurora Creator Studio</Badge>
          <h1 className="font-display text-2xl font-extrabold mt-1">
            Create, manage &amp; measure
          </h1>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/80 dark:bg-[#24201C] p-1">
          {[
            { id: 'upload', label: 'Upload / Draft' },
            { id: 'published', label: `Published (${publishedVideos.length})` },
            { id: 'drafts', label: `Drafts (${draftVideos.length})` },
            { id: 'analytics', label: 'Analytics' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === item.id
                  ? 'aurora-glow-btn text-white'
                  : 'text-[#5C5549] dark:text-[#B7B09E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: UPLOAD / CREATE */}
      {tab === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card padding="lg" className="lg:col-span-8 space-y-5">
            <div className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 p-3.5 text-xs text-sky-900 dark:text-sky-200">
              <strong>Storage Architecture Transparency:</strong> Attaching an MP4/WebM/MOV file uploads it to Aurora's local backend storage (<code className="font-mono">/uploads</code>) via a modular storage interface ready for Supabase/S3. Submitting without a video file creates a clearly labeled <strong>Demonstration Storyboard</strong> entry.
            </div>

            <FormField
              label="Video File (Optional for demo storyboard, Required for real upload)"
              error={fileError}
              helper="Accepted: MP4, WebM, MOV · Max 50 MB"
            >
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/70 dark:bg-slate-950/50 p-6 text-center cursor-pointer transition">
                <Upload className="w-6 h-6 text-indigo-500 mb-2" />
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {videoFile ? videoFile.name : 'Choose a short video file from your device'}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  {videoFile
                    ? `${formatFileSize(videoFile.size)} · Ready to upload`
                    : 'Or leave empty to test a labeled demonstration draft'}
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </FormField>

            <FormField label="Video Title" htmlFor="creator-title">
              <input
                id="creator-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 3 Patterns for Clean React State"
                className={INPUT_CLASSES}
              />
            </FormField>

            <FormField label="Description & Takeaways" htmlFor="creator-desc">
              <textarea
                id="creator-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize what viewers will learn or experience..."
                className={INPUT_CLASSES}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="Category" htmlFor="creator-cat">
                <select
                  id="creator-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VideoCategory)}
                  className={INPUT_CLASSES}
                >
                  {VIDEO_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Backdrop Palette" htmlFor="creator-palette">
                <select
                  id="creator-palette"
                  value={palette}
                  onChange={(e) => setPalette(e.target.value as VisualPalette)}
                  className={INPUT_CLASSES}
                >
                  {VISUAL_PALETTES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Tags (comma separated)" htmlFor="creator-tags">
                <input
                  id="creator-tags"
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="react, study, ui"
                  className={INPUT_CLASSES}
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                isLoading={submitting}
                onClick={() => void handleCreateVideo('published')}
              >
                <CheckCircle2 className="w-4 h-4" />
                {videoFile ? 'Upload & Publish' : 'Save Demo Storyboard'}
              </Button>
              <Button
                variant="outline"
                isLoading={submitting}
                onClick={() => void handleCreateVideo('draft')}
              >
                Save as Draft
              </Button>
            </div>
          </Card>

          <Card padding="lg" className="lg:col-span-4 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <h2 className="font-display font-bold text-base">Aurora AI Studio Helper</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Need caption hooks or angles for your video topic? Request structured ideas from Aurora AI.
            </p>
            <Button size="sm" variant="secondary" onClick={() => void handleSuggestCaptions()}>
              Suggest Captions for Current Topic
            </Button>
            {aiTip && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                {aiTip}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2 & 3: PUBLISHED OR DRAFTS LIST */}
      {(tab === 'published' || tab === 'drafts') && (
        <div className="space-y-4">
          {loading ? (
            <Card className="py-12 text-center text-sm text-slate-500">Loading content...</Card>
          ) : (tab === 'published' ? publishedVideos : draftVideos).length === 0 ? (
            <EmptyState
              icon={<Film className="w-6 h-6" />}
              title={tab === 'published' ? 'No published reels yet' : 'No drafts saved'}
              description="Use the Upload / Draft tab to upload a real video or save a draft."
              action={<Button onClick={() => setTab('upload')}>Create Content</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(tab === 'published' ? publishedVideos : draftVideos).map((vid) => (
                <Card key={vid.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <Badge tone="sky">{vid.category}</Badge>
                        <Badge tone={vid.sourceType === 'uploaded' ? 'emerald' : 'amber'}>
                          {vid.sourceType === 'uploaded' ? 'UPLOADED FILE' : 'DEMO STORYBOARD'}
                        </Badge>
                        <Badge tone={vid.status === 'published' ? 'indigo' : 'neutral'}>
                          {vid.status.toUpperCase()}
                        </Badge>
                      </div>
                      <h3 className="font-display font-bold text-base">{vid.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {formatRelativeTime(vid.createdAt)}
                        {vid.fileSizeBytes ? ` · ${formatFileSize(vid.fileSizeBytes)}` : ''}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {vid.description}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {formatCompactNumber(vid.viewsCount)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {vid.likesCount}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => void handleTogglePublish(vid)}>
                        {vid.status === 'published' ? 'Move to Draft' : 'Publish'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete video"
                        onClick={() => void handleDeleteVideo(vid.id)}
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ANALYTICS & DISABLED MONETIZATION PLACEHOLDER */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <div className="text-xs text-slate-500">Published / Drafts</div>
              <div className="font-display text-2xl font-extrabold mt-1">
                {analytics.publishedCount}{' '}
                <span className="text-sm font-normal text-slate-400">/ {analytics.draftCount}</span>
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-500">Total Views</div>
              <div className="font-display text-2xl font-extrabold mt-1">
                {formatCompactNumber(analytics.totalViews)}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-500">Likes & Saves</div>
              <div className="font-display text-2xl font-extrabold mt-1">
                {analytics.totalLikes + analytics.totalSaves}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-500">Engagement Rate</div>
              <div className="font-display text-2xl font-extrabold mt-1 text-indigo-600 dark:text-indigo-400">
                {analytics.engagementRatePercent}%
              </div>
            </Card>
          </div>

          <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-dashed">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-400" />
                <h3 className="font-display font-bold text-sm">
                  Creator Monetization Module (Disabled in MVP)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aurora does not simulate fake earnings or payouts. Verified payment processing and creator revenue share will be enabled in a future phase after KYC & ledger integration.
              </p>
            </div>
            <Badge tone="neutral">
              <BarChart3 className="w-3 h-3" />
              Top Category: {analytics.topCategory}
            </Badge>
          </Card>
        </div>
      )}
    </div>
  );
}
