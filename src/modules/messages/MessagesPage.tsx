/**
 * @file src/modules/messages/MessagesPage.tsx
 * @description Social-friendly Messages Hub uniting Friend chats, Work (freelance briefs & bids),
 *              and Professional (talent & networking inquiries) in one simple tabbed screen.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, MessageCircle, Search, Send, Sparkles, UserCheck, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/apiClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { WorkPage } from '../freelancing/WorkPage';
import { formatRelativeTime } from '../../utils/formatters';
import type { AppMode, SocialMessage, SocialMessageChannel, UserAccount } from '../../types';

function modeToSection(mode?: AppMode): 'friend' | 'work' | 'professional' {
  if (mode === 'freelance') return 'work';
  if (mode === 'creator') return 'professional';
  return 'friend';
}

export function MessagesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [section, setSection] = useState<'friend' | 'work' | 'professional'>(() =>
    modeToSection(user?.activeMode)
  );

  useEffect(() => {
    setSection(modeToSection(user?.activeMode));
  }, [user?.activeMode]);
  const [contacts, setContacts] = useState<UserAccount[]>([]);
  const [search, setSearch] = useState('');
  const [activePeer, setActivePeer] = useState<UserAccount | null>(null);
  const [messages, setMessages] = useState<SocialMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const loadDirectory = useCallback(async () => {
    try {
      const res = await apiRequest<{ users: UserAccount[] }>(
        `/api/users/directory?search=${encodeURIComponent(search.trim())}`
      );
      setContacts(res.users);
      if (!activePeer && res.users.length > 0) {
        setActivePeer(res.users[0]);
      }
    } catch {
      // Directory unavailable
    }
  }, [search, activePeer]);

  useEffect(() => {
    if (section !== 'work') {
      void loadDirectory();
    }
  }, [section, loadDirectory]);

  const loadThread = useCallback(
    async (peerId: string, channel: SocialMessageChannel) => {
      setLoadingMsgs(true);
      try {
        const res = await apiRequest<{ messages: SocialMessage[] }>(
          `/api/messages/social?peerId=${encodeURIComponent(peerId)}&channel=${channel}`
        );
        setMessages(res.messages);
      } catch {
        setMessages([]);
      } finally {
        setLoadingMsgs(false);
      }
    },
    []
  );

  useEffect(() => {
    if (activePeer && (section === 'friend' || section === 'professional')) {
      void loadThread(activePeer.id, section);
    }
  }, [activePeer, section, loadThread]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !draft.trim() || section === 'work') return;

    try {
      const res = await apiRequest<{ message: SocialMessage }>('/api/messages/social', {
        method: 'POST',
        body: JSON.stringify({
          recipientId: activePeer.id,
          channel: section,
          body: draft.trim(),
        }),
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    }
  };

  const visibleContacts =
    section === 'professional'
      ? contacts.filter(
          (c) => c.enabledModes.includes('freelance') || c.enabledModes.includes('creator')
        )
      : contacts;

  return (
    <div className="space-y-5">
      {/* Simple Social-First Header + 3 Clean Options: Friend · Work · Professional */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="indigo">
            <MessageCircle className="w-3 h-3" />
            Aurora Messages
          </Badge>
          <h1 className="font-display text-2xl font-extrabold mt-1">
            Stay connected across life &amp; work
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5549] dark:text-[#B7B09E]">
            Switch effortlessly between casual Friends chats, Work projects, and Professional connections.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/85 dark:bg-[#24201C] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSection('friend')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              section === 'friend'
                ? 'aurora-glow-btn text-white'
                : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Friend
          </button>
          <button
            type="button"
            onClick={() => setSection('work')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              section === 'work'
                ? 'aurora-work-glow text-white'
                : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Work
          </button>
          <button
            type="button"
            onClick={() => setSection('professional')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              section === 'professional'
                ? 'aurora-glow-btn text-white'
                : 'text-[#5C5549] dark:text-[#B7B09E]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Professional
          </button>
        </div>
      </div>

      {/* OPTION 2: WORK (Fiverr-inspired Projects & Client/Freelancer Threads) */}
      {section === 'work' ? (
        <WorkPage />
      ) : (
        /* OPTION 1 & 3: FRIEND / PROFESSIONAL SIMPLE INSTAGRAM-STYLE DM INBOX */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[520px]">
          {/* People List */}
          <Card padding="sm" className="md:col-span-4 flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#5C5549] dark:text-[#B7B09E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  section === 'friend' ? 'Find a friend...' : 'Find creators or talent...'
                }
                className="w-full rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-1.5 overflow-y-auto max-h-[430px]">
              {visibleContacts.length === 0 ? (
                <p className="text-xs text-[#5C5549] text-center py-8">No contacts found.</p>
              ) : (
                visibleContacts.map((person) => {
                  const selected = activePeer?.id === person.id;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => setActivePeer(person)}
                      className={`w-full text-left rounded-xl p-2.5 flex items-center gap-3 transition cursor-pointer ${
                        selected
                          ? 'bg-[#EBE2CC] dark:bg-[#24201C] border border-pink-500/60 shadow-xs'
                          : 'hover:bg-[#CFC6B1]/60 dark:hover:bg-[#2B2621]'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full aurora-glow-ring p-[2px] shrink-0">
                        <div
                          className="w-full h-full rounded-full flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: person.avatarColor }}
                        >
                          {person.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs truncate">{person.displayName}</span>
                          {person.isFollowing && (
                            <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] truncate">
                          {section === 'professional'
                            ? person.freelanceProfile.headline ||
                              person.creatorProfile.tagline ||
                              `@${person.username}`
                            : `@${person.username}`}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          {/* Chat Thread */}
          <Card padding="none" className="md:col-span-8 flex flex-col overflow-hidden">
            {activePeer ? (
              <>
                <div className="px-5 py-3.5 border-b border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/60 dark:bg-[#141210]/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full aurora-glow-ring p-[2px]">
                      <div
                        className="w-full h-full rounded-full flex items-center justify-center text-white text-xs font-bold"
                        style={{ backgroundColor: activePeer.avatarColor }}
                      >
                        {activePeer.displayName.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm">{activePeer.displayName}</div>
                      <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">
                        {section === 'friend'
                          ? `Friend chat · @${activePeer.username}`
                          : `Professional inquiry · ${activePeer.freelanceProfile.headline || 'Creator'}`}
                      </div>
                    </div>
                  </div>
                  <Badge tone={section === 'friend' ? 'indigo' : 'amber'}>
                    {section === 'friend' ? 'Friend' : 'Professional'}
                  </Badge>
                </div>

                <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[380px] min-h-[280px]">
                  {loadingMsgs ? (
                    <p className="text-xs text-[#5C5549] text-center py-8">Loading chat...</p>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-12 space-y-1.5">
                      <p className="text-sm font-semibold">
                        Start a {section} conversation with {activePeer.displayName}
                      </p>
                      <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                        {section === 'friend'
                          ? 'Share a reel, say hello, or catch up casually.'
                          : 'Ask about collaborations, portfolio work, or project availability.'}
                      </p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderId === user?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                              isMine
                                ? 'aurora-glow-btn text-white'
                                : 'bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E]'
                            }`}
                          >
                            <p>{m.body}</p>
                            <span
                              className={`block text-[10px] mt-1 ${
                                isMine ? 'text-white/75' : 'text-[#5C5549] dark:text-[#B7B09E]'
                              }`}
                            >
                              {formatRelativeTime(m.createdAt)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3.5 border-t border-[#B7B09E] dark:border-[#3D362E] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      section === 'friend'
                        ? `Message ${activePeer.displayName}...`
                        : `Send a professional note to ${activePeer.displayName}...`
                    }
                    className="flex-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/35"
                  />
                  <Button type="submit" aria-label="Send message">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#5C5549]">
                Select someone from the list to start messaging.
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
