/**
 * @file src/modules/discovery/ExplorePage.tsx
 * @description Instagram Explore-modeled visual discovery grid + Creator cards in warm Aurora palette.
 */

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Eye, Heart, Play, Search, UserCheck, UserPlus, Users } from 'lucide-react';
import { VIDEO_CATEGORIES, VISUAL_PALETTES } from '../../constants/aurora';
import { apiRequest } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { ReelCard } from './ReelCard';
import { formatCompactNumber } from '../../utils/formatters';
import type { UserAccount, VideoItem } from '../../types';

export function ExplorePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [tab, setTab] = useState<'videos' | 'creators'>('videos');

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [creators, setCreators] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeReel, setActiveReel] = useState<VideoItem | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setQuery(qParam);
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const params = new URLSearchParams();
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    if (query.trim()) params.set('search', query.trim());

    Promise.all([
      apiRequest<{ videos: VideoItem[] }>(`/api/videos?${params.toString()}`),
      apiRequest<{ creators: UserAccount[] }>(
        `/api/users/creators?search=${encodeURIComponent(query.trim())}`
      ),
    ])
      .then(([vRes, cRes]) => {
        if (cancelled) return;
        setVideos(vRes.videos);
        setCreators(cRes.creators);
      })
      .catch(() => {
        if (!cancelled) showToast('Unable to load Explore results.', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, selectedCategory, showToast]);

  const handleFollowCreator = async (creator: UserAccount) => {
    try {
      const res = await apiRequest<{ following: boolean }>(`/api/users/${creator.id}/follow`, {
        method: 'POST',
      });
      setCreators((prev) =>
        prev.map((c) =>
          c.id === creator.id
            ? {
                ...c,
                isFollowing: res.following,
                followersCount: c.followersCount + (res.following ? 1 : -1),
              }
            : c
        )
      );
      showToast(
        res.following ? `Following ${creator.displayName}` : `Unfollowed ${creator.displayName}`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update follow status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="indigo">
            <Compass className="w-3 h-3" />
            Explore Grid
          </Badge>
          <h1 className="font-display text-2xl font-extrabold mt-1">
            Discover reels &amp; creators
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/75 dark:bg-[#24201C] p-1">
          <button
            type="button"
            onClick={() => setTab('videos')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'videos' ? 'aurora-glow-btn text-white' : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            Reels Grid ({videos.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('creators')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'creators' ? 'aurora-glow-btn text-white' : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            Creators ({creators.length})
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 text-[#5C5549] dark:text-[#B7B09E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }}
            placeholder="Filter by title, hashtag, skill, or creator..."
            className="w-full rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] pl-9 pr-3 py-2.5 text-sm"
          />
        </div>

        {tab === 'videos' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {['All', ...VIDEO_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border shrink-0 transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'aurora-glow-btn text-white border-transparent'
                    : 'bg-[#DED6C1] dark:bg-[#1D1A17] text-[#1F1B16] dark:text-[#EBE2CC] border-[#B7B09E] dark:border-[#3D362E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <Card className="py-12 text-center text-sm text-[#5C5549]">Searching Aurora...</Card>
      ) : tab === 'videos' ? (
        videos.length === 0 ? (
          <EmptyState
            title="No matching reels"
            description="Try clearing your search term or switching categories."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('All');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          /* Instagram Explore-style Visual Tile Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {videos.map((video) => {
              const grad =
                VISUAL_PALETTES.find((p) => p.id === video.palette)?.gradient ||
                'from-[#231F1B] via-[#3A2E28] to-[#171411]';
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setActiveReel(video)}
                  className="group text-left rounded-3xl overflow-hidden border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1] dark:bg-[#1D1A17] aurora-glow-hover cursor-pointer flex flex-col"
                >
                  <div
                    className={`h-44 w-full bg-gradient-to-br ${grad} p-4 text-[#EBE2CC] flex flex-col justify-between relative`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="indigo">{video.category}</Badge>
                      <Badge tone={video.sourceType === 'uploaded' ? 'emerald' : 'amber'}>
                        {video.sourceType === 'uploaded' ? 'UPLOAD' : 'DEMO'}
                      </Badge>
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-white line-clamp-2">
                        {video.title}
                      </h3>
                      <span className="w-9 h-9 rounded-full aurora-glow-btn text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition">
                        <Play className="w-4 h-4 ml-0.5" />
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs text-[#5C5549] dark:text-[#B7B09E]">
                    <span className="font-bold text-[#1F1B16] dark:text-[#EBE2CC]">
                      @{video.creatorUsername}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {formatCompactNumber(video.viewsCount)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-pink-500" /> {video.likesCount}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : creators.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No creators found"
          description="No creator accounts matched your query."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {creators.map((creator) => (
            <Card key={creator.id} className="flex items-start justify-between gap-4 aurora-glow-hover">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full aurora-glow-ring p-[2.5px] shrink-0">
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: creator.avatarColor }}
                  >
                    {creator.displayName.slice(0, 2).toUpperCase()}
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base truncate">{creator.displayName}</h3>
                  <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                    @{creator.username} · {creator.followersCount} followers
                  </p>
                  {creator.creatorProfile.tagline && (
                    <p className="text-xs font-semibold text-pink-600 dark:text-pink-400 mt-1">
                      {creator.creatorProfile.tagline}
                    </p>
                  )}
                  <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] mt-1 line-clamp-2">
                    {creator.creatorProfile.creatorBio || creator.bio}
                  </p>
                </div>
              </div>

              {user?.id !== creator.id && (
                <Button
                  size="sm"
                  variant={creator.isFollowing ? 'outline' : 'primary'}
                  onClick={() => void handleFollowCreator(creator)}
                  className="shrink-0"
                >
                  {creator.isFollowing ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Follow
                    </>
                  )}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(activeReel)}
        onClose={() => setActiveReel(null)}
        title={activeReel?.title || 'Reel Preview'}
        maxWidthClass="max-w-4xl"
      >
        {activeReel && (
          <ReelCard
            video={activeReel}
            onUpdated={(updated) => {
              setActiveReel(updated);
              setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
            }}
          />
        )}
      </Modal>
    </div>
  );
}
