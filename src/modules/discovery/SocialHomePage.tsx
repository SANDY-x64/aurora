/**
 * @file src/modules/discovery/SocialHomePage.tsx
 * @description Instagram-style Social Home Feed featuring Friends Stories bar, Story Viewer modal,
 *              and social feed cards.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ChevronRight,
  Clapperboard,
  Clock,
  MessageCircle,
  Play,
  Plus,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { VISUAL_PALETTES } from '../../constants/aurora';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/apiClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Modal } from '../../components/common/Modal';
import { ReelCard } from './ReelCard';
import { formatRelativeTime } from '../../utils/formatters';
import type { UserAccount, VideoItem } from '../../types';

export function SocialHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [friends, setFriends] = useState<UserAccount[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewedStoryIds, setViewedStoryIds] = useState<string[]>([]);
  const [activeStoryFriend, setActiveStoryFriend] = useState<UserAccount | null>(null);
  const [filterFriendId, setFilterFriendId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiRequest<{ users: UserAccount[] }>('/api/users/directory'),
      apiRequest<{ videos: VideoItem[] }>('/api/videos'),
    ])
      .then(([dirRes, vidRes]) => {
        // Show followed friends first, then remaining community friends
        const sorted = [...dirRes.users].sort(
          (a, b) => Number(Boolean(b.isFollowing)) - Number(Boolean(a.isFollowing))
        );
        setFriends(sorted);
        setVideos(vidRes.videos);
      })
      .catch(() => {
        setFriends([]);
        setVideos([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const openFriendStory = (friend: UserAccount) => {
    setActiveStoryFriend(friend);
    setViewedStoryIds((prev) => (prev.includes(friend.id) ? prev : [...prev, friend.id]));
  };

  const friendVideosMap = useMemo(() => {
    const map = new Map<string, VideoItem[]>();
    for (const v of videos) {
      const list = map.get(v.creatorId) || [];
      list.push(v);
      map.set(v.creatorId, list);
    }
    return map;
  }, [videos]);

  const displayedVideos = useMemo(() => {
    if (!filterFriendId) return videos;
    return videos.filter((v) => v.creatorId === filterFriendId);
  }, [videos, filterFriendId]);

  const activeStoryReels = activeStoryFriend
    ? friendVideosMap.get(activeStoryFriend.id) || []
    : [];
  const latestStoryReel = activeStoryReels[0];

  const handleNextFriendStory = () => {
    if (!activeStoryFriend || friends.length === 0) return;
    const idx = friends.findIndex((f) => f.id === activeStoryFriend.id);
    const next = friends[(idx + 1) % friends.length];
    openFriendStory(next);
  };

  const filteredFriend = friends.find((f) => f.id === filterFriendId);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Greeting + Quick Reels & Messages */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 aurora-glow-hover">
        <div className="space-y-1">
          <Badge tone="indigo">
            <Sparkles className="w-3 h-3" />
            Aurora Social Home
          </Badge>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold">
            Welcome, {user?.displayName || 'Friend'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5549] dark:text-[#B7B09E]">
            Check your friends&apos; stories below, catch up in Messages, or watch Reels.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Link to="/reels">
            <Button size="md">
              <Clapperboard className="w-4 h-4" />
              Watch Reels
            </Button>
          </Link>
          <Link to="/messages">
            <Button size="md" variant="outline">
              {user?.activeMode === 'freelance' ? (
                <>
                  <Briefcase className="w-4 h-4" />
                  Work
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  Messages
                </>
              )}
            </Button>
          </Link>
        </div>
      </Card>

      {/* Instagram-style Stories of Friends */}
      <Card padding="sm" className="space-y-2">
        <div className="flex items-center justify-between px-2 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E]">
            Friends Stories
          </span>
          {filterFriendId && filteredFriend && (
            <button
              type="button"
              onClick={() => setFilterFriendId(null)}
              className="inline-flex items-center gap-1 text-xs font-bold text-pink-600 dark:text-pink-400 hover:underline cursor-pointer"
            >
              Filtering by @{filteredFriend.username} <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-1.5 px-2">
          {/* Your Story Bubble */}
          {user && (
            <Link
              to="/create"
              className="flex flex-col items-center gap-1.5 shrink-0 group"
              title="Add to your story in Creator Studio"
            >
              <div className="relative w-15 h-15 rounded-full border-2 border-dashed border-[#B7B09E] dark:border-[#3D362E] p-[2px] group-hover:border-pink-500 transition">
                <div
                  className="w-full h-full rounded-full flex items-center justify-center text-white font-display font-bold text-sm"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.displayName.slice(0, 2).toUpperCase()}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full aurora-glow-btn text-white flex items-center justify-center border-2 border-[#DED6C1] dark:border-[#1D1A17]">
                  <Plus className="w-3 h-3" />
                </span>
              </div>
              <span className="text-[11px] font-semibold">Your Story</span>
            </Link>
          )}

          {/* Friends Story Circles */}
          {friends.map((friend) => {
            const seen = viewedStoryIds.includes(friend.id);
            const isFiltered = filterFriendId === friend.id;
            const firstName = friend.displayName.split(' ')[0];
            return (
              <button
                key={friend.id}
                type="button"
                onClick={() => openFriendStory(friend)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
              >
                <div
                  className={`w-15 h-15 rounded-full p-[2.5px] transition ${
                    isFiltered || !seen
                      ? 'aurora-glow-ring group-hover:scale-105'
                      : 'bg-[#CFC6B1] dark:bg-[#2B2621]'
                  }`}
                >
                  <div className="w-full h-full rounded-full bg-[#DED6C1] dark:bg-[#1D1A17] p-[2px]">
                    <div
                      className="w-full h-full rounded-full flex items-center justify-center text-white font-display font-bold text-sm"
                      style={{ backgroundColor: friend.avatarColor }}
                    >
                      {friend.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold max-w-[68px] truncate flex items-center gap-0.5">
                  {firstName}
                  {friend.isFollowing && (
                    <UserCheck className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Social Feed */}
      {loading ? (
        <Card className="py-12 text-center text-sm text-[#5C5549]">Loading social feed...</Card>
      ) : displayedVideos.length === 0 ? (
        <Card className="py-12 text-center space-y-3">
          <p className="text-sm font-semibold">
            {filteredFriend
              ? `${filteredFriend.displayName} has not published a reel yet.`
              : 'No feed posts available yet.'}
          </p>
          {filterFriendId && (
            <Button size="sm" variant="outline" onClick={() => setFilterFriendId(null)}>
              Show All Friends&apos; Posts
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-[#5C5549] dark:text-[#B7B09E]">
            <span>
              {filteredFriend
                ? `Posts from ${filteredFriend.displayName}`
                : `Showing ${displayedVideos.length} feed post(s)`}
            </span>
            <Link
              to="/reels"
              className="inline-flex items-center gap-1 font-bold text-pink-600 dark:text-pink-400 hover:underline"
            >
              <Clock className="w-3.5 h-3.5" />
              Open continuous Reels player <Play className="w-3 h-3" />
            </Link>
          </div>

          {displayedVideos.slice(0, 4).map((video) => (
            <ReelCard
              key={video.id}
              video={video}
              onUpdated={(updated) =>
                setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)))
              }
            />
          ))}
        </div>
      )}

      {/* Friend Story Viewer Modal */}
      <Modal
        isOpen={Boolean(activeStoryFriend)}
        onClose={() => setActiveStoryFriend(null)}
        title={activeStoryFriend ? `${activeStoryFriend.displayName}'s Story` : 'Friend Story'}
        subtitle={activeStoryFriend ? `@${activeStoryFriend.username}` : undefined}
      >
        {activeStoryFriend && (
          <div className="space-y-4">
            {/* Story Progress Indicator */}
            <div className="h-1 w-full rounded-full bg-[#CFC6B1] dark:bg-[#2B2621] overflow-hidden">
              <div className="h-full w-full aurora-glow-btn" />
            </div>

            {latestStoryReel ? (
              <div
                className={`rounded-2xl bg-gradient-to-br ${
                  VISUAL_PALETTES.find((p) => p.id === latestStoryReel.palette)?.gradient ||
                  'from-[#231F1B] via-[#3A2E28] to-[#171411]'
                } p-5 text-[#EBE2CC] space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <Badge tone="indigo">{latestStoryReel.category}</Badge>
                  <span className="text-[11px] text-[#EBE2CC]/75">
                    {formatRelativeTime(latestStoryReel.createdAt)}
                  </span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-white">
                  {latestStoryReel.title}
                </h3>
                <p className="text-sm text-[#EBE2CC]/90 leading-relaxed">
                  {latestStoryReel.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {latestStoryReel.tags.map((t) => (
                    <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-white/15">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <Card className="space-y-2">
                <p className="text-sm font-semibold">
                  {activeStoryFriend.creatorProfile.tagline || activeStoryFriend.displayName}
                </p>
                <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                  {activeStoryFriend.bio || 'Active on Aurora social discovery.'}
                </p>
              </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setActiveStoryFriend(null);
                    navigate('/messages');
                  }}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Message {activeStoryFriend.displayName.split(' ')[0]}
                </Button>
                {activeStoryReels.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFilterFriendId(activeStoryFriend.id);
                      setActiveStoryFriend(null);
                    }}
                  >
                    Filter Feed
                  </Button>
                )}
              </div>

              {friends.length > 1 && (
                <Button size="sm" variant="ghost" onClick={handleNextFriendStory}>
                  Next Story
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
