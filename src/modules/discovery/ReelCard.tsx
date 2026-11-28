/**
 * @file src/modules/discovery/ReelCard.tsx
 * @description Mobile & Tablet Screen-Fit Instagram Reels Card:
 *              - Pure vertical 9:16 viewport fitting cleanly in mobile/tablet/desktop screens
 *              - Right-side vertical action rail (Like, Comment, Save, Share, Report)
 *              - Clicking the description opens the full Reel Details drawer/modal
 */

import React, { useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { VISUAL_PALETTES } from '../../constants/aurora';
import { apiRequest } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { ReportModal } from '../../components/common/ReportModal';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatters';
import type { VideoComment, VideoItem } from '../../types';

interface ReelCardProps {
  video: VideoItem;
  onUpdated: (updated: VideoItem) => void;
  onWatched?: (videoId: string) => void;
  onReelClick?: () => void;
  autoPlay?: boolean;
  fitScreen?: boolean;
}

export function ReelCard({
  video,
  onUpdated,
  onWatched,
  onReelClick,
  autoPlay = false,
  fitScreen = false,
}: ReelCardProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isPlayingDemo, setIsPlayingDemo] = useState(autoPlay);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [comments, setComments] = useState<VideoComment[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);

  const paletteGradient =
    VISUAL_PALETTES.find((p) => p.id === video.palette)?.gradient ||
    'from-[#231F1B] via-[#3A2E28] to-[#171411]';

  const handleToggleLike = async () => {
    try {
      const res = await apiRequest<{ liked: boolean }>(`/api/videos/${video.id}/like`, {
        method: 'POST',
      });
      onUpdated({
        ...video,
        isLiked: res.liked,
        likesCount: video.likesCount + (res.liked ? 1 : -1),
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to like video.', 'error');
    }
  };

  const handleToggleSave = async () => {
    try {
      const res = await apiRequest<{ saved: boolean }>(`/api/videos/${video.id}/save`, {
        method: 'POST',
      });
      onUpdated({
        ...video,
        isSaved: res.saved,
        savesCount: video.savesCount + (res.saved ? 1 : -1),
      });
      showToast(res.saved ? 'Saved to your library.' : 'Removed from saved.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save video.', 'error');
    }
  };

  const handleToggleFollow = async () => {
    try {
      const res = await apiRequest<{ following: boolean }>(`/api/users/${video.creatorId}/follow`, {
        method: 'POST',
      });
      onUpdated({ ...video, isFollowingCreator: res.following });
      showToast(
        res.following ? `Following ${video.creatorName}` : `Unfollowed ${video.creatorName}`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update follow status.', 'error');
    }
  };

  const handleOpenComments = async () => {
    setCommentsOpen(true);
    setLoadingComments(true);
    try {
      const res = await apiRequest<{ comments: VideoComment[] }>(`/api/videos/${video.id}/comments`);
      setComments(res.comments);
    } catch {
      showToast('Failed to load comments.', 'error');
    } finally {
      setLoadingComments(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      const res = await apiRequest<{ comment: VideoComment }>(`/api/videos/${video.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: commentBody }),
      });
      setComments((prev) => [res.comment, ...prev]);
      setCommentBody('');
      onUpdated({ ...video, commentsCount: video.commentsCount + 1 });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to post comment.', 'error');
    }
  };

  const handleShare = async () => {
    const shareText = `${video.title} by @${video.creatorUsername} on Aurora`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      showToast('Video reference copied to clipboard.', 'success');
    } catch {
      showToast(shareText, 'info');
    }
  };

  const handlePlayDemo = () => {
    const next = !isPlayingDemo;
    setIsPlayingDemo(next);
    if (next) {
      void apiRequest(`/api/videos/${video.id}/view`, { method: 'POST' }).catch(() => {});
      onWatched?.(video.id);
    }
  };

  const isOwnVideo = user?.id === video.creatorId;

  const containerSizeClass = fitScreen
    ? 'w-full max-w-[430px] mx-auto h-[calc(100dvh-10.75rem)] sm:h-[calc(100dvh-11.5rem)] lg:h-[calc(100dvh-8.5rem)] min-h-[440px] max-h-[760px]'
    : 'w-full max-w-[430px] mx-auto h-[520px] sm:h-[560px]';

  return (
    <article
      onClick={() => onReelClick?.()}
      className={`reel-slide relative ${containerSizeClass} rounded-3xl overflow-hidden border border-[#B7B09E] dark:border-[#3D362E] bg-gradient-to-br ${paletteGradient} text-[#EBE2CC] shadow-xl flex flex-col justify-between p-4 select-text`}
    >
      {/* Top Overlay Pills */}
      <div className="flex items-center justify-between gap-2 z-10">
        <Badge tone="indigo">{video.category}</Badge>
        <Badge tone={video.sourceType === 'uploaded' ? 'emerald' : 'amber'}>
          {video.sourceType === 'uploaded' ? 'USER UPLOAD' : 'DEMO CONTENT'}
        </Badge>
      </div>

      {/* Center Media + Insta Right Action Rail */}
      <div className="relative flex-1 flex items-center justify-center my-2 min-h-0">
        {video.sourceType === 'uploaded' && video.videoUrl ? (
          <video
            src={video.videoUrl}
            controls
            autoPlay={autoPlay}
            muted={autoPlay}
            loop
            playsInline
            onClick={(e) => {
              e.stopPropagation();
              onReelClick?.();
            }}
            onPlay={() => {
              void apiRequest(`/api/videos/${video.id}/view`, { method: 'POST' }).catch(() => {});
              onWatched?.(video.id);
            }}
            className="w-full h-full rounded-2xl object-contain bg-black/45 pr-12"
          />
        ) : (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onReelClick?.();
              handlePlayDemo();
            }}
            className="w-full h-full flex flex-col items-center justify-center text-center space-y-3 pr-12 cursor-pointer"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReelClick?.();
                handlePlayDemo();
              }}
              aria-label={isPlayingDemo ? 'Pause demonstration preview' : 'Play demonstration preview'}
              className="w-16 h-16 rounded-full aurora-glow-btn flex items-center justify-center transition hover:scale-105 cursor-pointer"
            >
              {isPlayingDemo ? (
                <Pause className="w-7 h-7 text-white" />
              ) : (
                <Play className="w-7 h-7 text-white ml-0.5" />
              )}
            </button>
            <div className="space-y-1 max-w-xs px-2">
              <p className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
                {isPlayingDemo ? 'Playing Demo Storyboard' : 'Tap to Play Preview'}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-extrabold leading-snug text-white">
                {video.title}
              </h3>
            </div>
            <span className="text-[11px] text-[#EBE2CC]/80">
              ~{video.durationSeconds}s · {formatCompactNumber(video.viewsCount)} views
            </span>
          </div>
        )}

        {/* Instagram-style Vertical Action Rail on Right */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 bottom-1 flex flex-col items-center gap-3 z-20"
        >
          <button
            type="button"
            onClick={() => void handleToggleLike()}
            aria-pressed={video.isLiked}
            aria-label="Like reel"
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
          >
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                video.isLiked
                  ? 'bg-pink-500 border-pink-400 text-white shadow-[0_0_16px_rgba(236,72,153,0.6)]'
                  : 'bg-black/35 border-white/20 text-white group-hover:bg-black/55'
              }`}
            >
              <Heart className={`w-5 h-5 ${video.isLiked ? 'fill-current' : ''}`} />
            </span>
            <span className="text-[11px] font-bold">{formatCompactNumber(video.likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleOpenComments()}
            aria-label="Open comments"
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
          >
            <span className="w-10 h-10 rounded-full bg-black/35 border border-white/20 text-white flex items-center justify-center backdrop-blur-md group-hover:bg-black/55">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-bold">{video.commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleToggleSave()}
            aria-pressed={video.isSaved}
            aria-label="Save reel"
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
          >
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                video.isSaved
                  ? 'bg-amber-500 border-amber-300 text-white shadow-[0_0_14px_rgba(245,158,11,0.55)]'
                  : 'bg-black/35 border-white/20 text-white group-hover:bg-black/55'
              }`}
            >
              <Bookmark className={`w-5 h-5 ${video.isSaved ? 'fill-current' : ''}`} />
            </span>
            <span className="text-[11px] font-bold">{video.isSaved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Share reel"
            className="flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-black/35 border border-white/20 text-white flex items-center justify-center backdrop-blur-md hover:bg-black/55">
              <Share2 className="w-4.5 h-4.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            aria-label="Report video"
            title="Report content"
            className="w-9 h-9 rounded-full bg-black/30 border border-white/15 text-white/80 hover:text-rose-300 flex items-center justify-center cursor-pointer"
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Overlay: Creator Bar + Clickable Description (opens full details) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="space-y-2 pr-12 z-10 bg-gradient-to-t from-black/60 via-black/25 to-transparent -mx-4 -mb-4 px-4 pb-4 pt-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full aurora-glow-ring p-[2px] shrink-0">
            <div className="w-full h-full rounded-full bg-[#1F1B16] flex items-center justify-center text-xs font-bold text-[#EBE2CC]">
              {video.creatorName.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">@{video.creatorUsername}</div>
            <div className="text-[10px] text-[#EBE2CC]/75">
              {formatRelativeTime(video.createdAt)}
            </div>
          </div>
          {!isOwnVideo && (
            <button
              type="button"
              onClick={() => void handleToggleFollow()}
              className={`ml-1 rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer ${
                video.isFollowingCreator
                  ? 'bg-white/20 border-white/40 text-white'
                  : 'aurora-glow-btn border-white/30 text-white'
              }`}
            >
              {video.isFollowingCreator ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        {/* Clicking Description opens Reel Details Modal */}
        <button
          type="button"
          onClick={() => setDetailsOpen(true)}
          aria-label="Open full reel details"
          className="w-full text-left group cursor-pointer rounded-xl hover:bg-white/10 p-1 -m-1 transition"
        >
          <p className="text-xs text-[#EBE2CC]/95 line-clamp-2 leading-relaxed">
            {video.description}{' '}
            <span className="font-bold text-amber-300 group-hover:underline">...more</span>
          </p>
        </button>
      </div>

      {/* Reel Details Modal (Opened when clicking Reel Description) */}
      <Modal
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={video.title}
        subtitle={`${video.creatorName} (@${video.creatorUsername})`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="font-display font-bold text-base">{video.creatorName}</span>
              <span className="ml-2 text-xs text-[#5C5549] dark:text-[#B7B09E]">
                @{video.creatorUsername}
              </span>
            </div>
            {!isOwnVideo && (
              <Button
                size="sm"
                variant={video.isFollowingCreator ? 'outline' : 'primary'}
                onClick={() => void handleToggleFollow()}
              >
                {video.isFollowingCreator ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    Follow Creator
                  </>
                )}
              </Button>
            )}
          </div>

          <p className="text-sm text-[#5C5549] dark:text-[#B7B09E] leading-relaxed">
            {video.description}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {video.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-1 rounded-full bg-[#CFC6B1]/80 dark:bg-[#24201C] border border-[#B7B09E] dark:border-[#3D362E] font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>

          {video.sourceType === 'demo' && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-300">
              Demonstration Entry: Uses Aurora&apos;s sample storyboard rather than a real uploaded video file.
            </div>
          )}

          <div className="pt-3 border-t border-[#B7B09E] dark:border-[#3D362E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5549] dark:text-[#B7B09E]">
            <span>
              {formatCompactNumber(video.viewsCount)} views · {video.likesCount} likes ·{' '}
              {video.commentsCount} comments
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setDetailsOpen(false);
                void handleOpenComments();
              }}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              View Discussion
            </Button>
          </div>
        </div>
      </Modal>

      {/* Comments Modal */}
      <Modal
        isOpen={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        title={`Comments · ${video.title}`}
        subtitle={`${video.commentsCount} comment(s)`}
      >
        <div className="space-y-4">
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              type="text"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add a thoughtful comment..."
              className="flex-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm">
              Post
            </Button>
          </form>

          {loadingComments ? (
            <p className="text-xs text-[#5C5549]">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-[#5C5549] py-4 text-center">
              No comments yet. Start the conversation!
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/80 dark:bg-[#141210] p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">
                      {c.displayName} (@{c.username})
                    </span>
                    <span className="text-[#5C5549] dark:text-[#B7B09E]">
                      {formatRelativeTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm mt-1">{c.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="video"
        targetId={video.id}
        targetLabel={video.title}
      />
    </article>
  );
}
