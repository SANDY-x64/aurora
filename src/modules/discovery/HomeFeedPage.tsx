/**
 * @file src/modules/discovery/HomeFeedPage.tsx
 * @description Mobile & Tablet Screen-Fit Reels Experience:
 *              - Starts playing reels immediately
 *              - Top options bar hides automatically once clicking on the reel
 *              - Supports touch swipe up/down and Prev/Next buttons
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { SESSION_DURATIONS, VIDEO_CATEGORIES } from '../../constants/aurora';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/apiClient';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { ReelCard } from './ReelCard';
import { formatSessionTimer } from '../../utils/formatters';
import type { VideoItem } from '../../types';

export function HomeFeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [timerMinutes, setTimerMinutes] = useState<5 | 15 | 30 | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [timerPaused, setTimerPaused] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  // Hides top options bar once user clicks on the reel
  const [optionsVisible, setOptionsVisible] = useState(true);

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);

  const touchStartY = useRef<number | null>(null);

  const loadFeedVideos = useCallback(async (category: string) => {
    setLoading(true);
    try {
      const query =
        category && category !== 'All'
          ? `?category=${encodeURIComponent(category)}`
          : '';
      const res = await apiRequest<{ videos: VideoItem[] }>(`/api/videos${query}`);
      setVideos(res.videos);
      setCurrentIndex(0);
      if (res.videos[0]) {
        setWatchedIds((prev) =>
          prev.includes(res.videos[0].id) ? prev : [...prev, res.videos[0].id]
        );
      }
    } catch {
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeedVideos(selectedCategory);
  }, [selectedCategory, loadFeedVideos]);

  useEffect(() => {
    if (!timerMinutes || timerPaused || sessionCompleted) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSessionCompleted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerMinutes, timerPaused, sessionCompleted]);

  const handleSelectTimer = (mins: 5 | 15 | 30 | null) => {
    setTimerMinutes(mins);
    setTimerPaused(false);
    setSessionCompleted(false);
    if (mins) {
      setSecondsLeft(mins * 60);
    }
  };

  const handleVideoUpdated = (updated: VideoItem) => {
    setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
  };

  const handleMarkWatched = (videoId: string) => {
    setWatchedIds((prev) => (prev.includes(videoId) ? prev : [...prev, videoId]));
  };

  const goPrev = () => setCurrentIndex((i) => Math.max(0, i - 1));
  const goNext = () => {
    const nextIdx = Math.min(videos.length - 1, currentIndex + 1);
    setCurrentIndex(nextIdx);
    if (videos[nextIdx]) handleMarkWatched(videos[nextIdx].id);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const delta = touchStartY.current - endY;
    if (delta > 45) goNext();
    else if (delta < -45) goPrev();
    touchStartY.current = null;
  };

  const savedInFeedCount = useMemo(
    () => videos.filter((v) => v.isSaved).length,
    [videos]
  );

  if (sessionCompleted) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <Card padding="lg" className="text-center space-y-5 shadow-xl">
          <div className="w-16 h-16 rounded-2xl aurora-work-glow text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <Badge tone="emerald">Session Complete</Badge>
            <h1 className="font-display text-2xl font-extrabold">
              Nice focus, {user?.displayName || 'Creator'}!
            </h1>
            <p className="text-sm text-[#5C5549] dark:text-[#B7B09E]">
              {timerMinutes
                ? `Your ${timerMinutes}-minute Reels session finished cleanly.`
                : 'You wrapped up this Reels session.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-2">
            <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] p-3">
              <div className="font-display font-bold text-lg">
                {timerMinutes ? `${timerMinutes}m` : 'Open'}
              </div>
              <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Timer</div>
            </div>
            <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] p-3">
              <div className="font-display font-bold text-lg">{watchedIds.length}</div>
              <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Reels Viewed</div>
            </div>
            <div className="rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] p-3">
              <div className="font-display font-bold text-lg">{savedInFeedCount}</div>
              <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">Saved</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Button
              onClick={() => {
                setSessionCompleted(false);
                if (timerMinutes) setSecondsLeft(timerMinutes * 60);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Keep Watching Reels
            </Button>
            <Button variant="outline" onClick={() => navigate('/profile')}>
              View Saved Library
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentVideo = videos[currentIndex];

  return (
    <div className="space-y-2.5 max-w-[460px] mx-auto">
      {/* Top Options Bar — automatically hides once user clicks on the reel */}
      {optionsVisible ? (
        <Card padding="sm" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              {['All', ...VIDEO_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border shrink-0 transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'aurora-glow-btn text-white border-transparent'
                      : 'bg-[#EBE2CC] dark:bg-[#141210] text-[#1F1B16] dark:text-[#EBE2CC] border-[#B7B09E] dark:border-[#3D362E]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#5C5549] dark:text-[#B7B09E]" />
              <button
                type="button"
                onClick={() => handleSelectTimer(null)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  timerMinutes === null
                    ? 'bg-[#1F1B16] text-[#EBE2CC] dark:bg-[#EBE2CC] dark:text-[#141210]'
                    : 'text-[#5C5549] dark:text-[#B7B09E] hover:bg-[#CFC6B1]/60'
                }`}
              >
                Open
              </button>
              {SESSION_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSelectTimer(mins)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                    timerMinutes === mins
                      ? 'aurora-glow-btn text-white'
                      : 'text-[#5C5549] dark:text-[#B7B09E] hover:bg-[#CFC6B1]/60'
                  }`}
                >
                  {mins}m
                </button>
              ))}

              {timerMinutes && (
                <>
                  <span className="ml-1 rounded-full bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-2.5 py-0.5 text-[11px] font-bold">
                    {formatSessionTimer(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
                    className="p-1 text-[#5C5549] dark:text-[#B7B09E] cursor-pointer"
                  >
                    {timerPaused ? (
                      <PlayCircle className="w-4 h-4" />
                    ) : (
                      <PauseCircle className="w-4 h-4" />
                    )}
                  </button>
                  <Button size="sm" variant="outline" onClick={() => setSessionCompleted(true)}>
                    End
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>
      ) : (
        /* Ultra-compact single bar when options are hidden for full mobile/tablet screen fit */
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setOptionsVisible(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/90 dark:bg-[#1D1A17]/90 px-3 py-1 text-[11px] font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3 text-pink-500" />
            <span>{selectedCategory}</span>
            {timerMinutes && (
              <span className="text-amber-500 font-bold">· {formatSessionTimer(secondsLeft)}</span>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] font-semibold mr-1">
              {currentIndex + 1}/{videos.length}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={goPrev}
              aria-label="Previous reel"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={currentIndex >= videos.length - 1}
              onClick={goNext}
              aria-label="Next reel"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Compact Prev/Next Row when options are visible */}
      {optionsVisible && videos.length > 0 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-[#5C5549] dark:text-[#B7B09E]">
            Reel {currentIndex + 1} of {videos.length} · Tap reel to hide bar
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={goPrev}
              aria-label="Previous reel"
            >
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={currentIndex >= videos.length - 1}
              onClick={goNext}
              aria-label="Next reel"
            >
              <ChevronDown className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Active Screen-Fit Reel Viewport */}
      {loading ? (
        <Card className="py-16 text-center text-sm text-[#5C5549]">Loading Reels...</Card>
      ) : videos.length === 0 ? (
        <EmptyState
          title={`No reels in ${selectedCategory} yet`}
          description="Switch back to All categories or upload your own in Creator Studio."
          action={<Button onClick={() => setSelectedCategory('All')}>Show All Reels</Button>}
        />
      ) : (
        <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          {currentVideo && (
            <ReelCard
              key={currentVideo.id}
              video={currentVideo}
              autoPlay
              fitScreen
              onReelClick={() => setOptionsVisible(false)}
              onUpdated={handleVideoUpdated}
              onWatched={handleMarkWatched}
            />
          )}
        </div>
      )}
    </div>
  );
}
