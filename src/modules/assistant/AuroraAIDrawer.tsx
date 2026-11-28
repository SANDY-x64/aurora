/**
 * @file src/modules/assistant/AuroraAIDrawer.tsx
 * @description Aurora AI Chatbot Drawer with a clean Vocals-Only Stage (animated voice waveform)
 *              and tuned sweet, smooth female Web Speech API voice selection.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { askAuroraAI } from '../../services/auroraAiService';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import type { AuroraAIResponse, AuroraAITask } from '../../types';

interface MessageEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: Pick<AuroraAIResponse, 'providerMode' | 'modelLabel' | 'disclaimer'>;
}

const QUICK_ACTIONS: Array<{ task: AuroraAITask; label: string; samplePrompt: string }> = [
  { task: 'recommend_learning', label: 'Learning Plan', samplePrompt: 'Focus on deep learning' },
  { task: 'content_ideas', label: 'Reel Ideas', samplePrompt: 'Short educational tech & design reels' },
  { task: 'suggest_captions', label: 'Captions', samplePrompt: 'Accessible UI design tips' },
  { task: 'content_schedule', label: 'Schedule', samplePrompt: 'Consistent 3x/week creator cadence' },
  { task: 'suggest_freelance', label: 'Freelance Tips', samplePrompt: 'Positioning for product & web work' },
  { task: 'draft_proposal', label: 'Proposal Draft', samplePrompt: 'Responsive web application MVP' },
];

const WAVE_HEIGHTS = [28, 52, 78, 44, 88, 100, 64, 92, 48, 96, 72, 56, 86, 42, 76, 62, 46, 30];

/**
 * Picks the smoothest, warmest female English voice available in the user's browser.
 */
function pickSweetFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  const preferredPatterns = [
    /aria.*natural/i,
    /jenny.*natural/i,
    /ava.*natural/i,
    /emma.*natural/i,
    /google uk english female/i,
    /samantha/i,
    /serena/i,
    /victoria/i,
    /zira/i,
    /hazel/i,
    /susan/i,
    /karen/i,
    /moira/i,
    /female/i,
    /google us english/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = pool.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  // Avoid known male voice names if falling back
  const nonMale = pool.find(
    (v) => !/\b(david|mark|george|daniel|guy|ryan|andrew|chris|eric|james|alex|richard)\b/i.test(v.name)
  );
  return nonMale || pool[0] || null;
}

/**
 * Strips markdown bullets/hashtags so spoken audio flows smoothly and naturally.
 */
function formatTextForSmoothSpeech(raw: string): string {
  return raw
    .replace(/[#*_`•]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 380);
}

export function AuroraAIDrawer({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('Sweet Smooth Voice');
  const talkTimerRef = useRef<number | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const [messages, setMessages] = useState<MessageEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! How can I assist you today? Pick a workflow below or ask me about reels, creator ideas, or freelance proposals.',
    },
  ]);

  const refreshVoices = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    const chosen = pickSweetFemaleVoice(voices);
    if (chosen) {
      voiceRef.current = chosen;
      setSelectedVoiceName(chosen.name.replace(/Microsoft |Google /g, ''));
    }
  }, []);

  useEffect(() => {
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      };
    }
  }, [refreshVoices]);

  const stopSpeaking = useCallback(() => {
    if (talkTimerRef.current) {
      window.clearTimeout(talkTimerRef.current);
      talkTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsTalking(false);
  }, []);

  const speakSmoothReply = useCallback(
    (rawText: string) => {
      stopSpeaking();
      setIsTalking(true);

      const cleanText = formatTextForSmoothSpeech(rawText);
      if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window && cleanText) {
        refreshVoices();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        if (voiceRef.current) {
          utterance.voice = voiceRef.current;
        }
        // Tuned for a sweet, gentle, smooth feminine vocal tone
        utterance.pitch = 1.14;
        utterance.rate = 0.95;
        utterance.volume = 0.95;
        utterance.onend = () => setIsTalking(false);
        utterance.onerror = () => setIsTalking(false);
        window.speechSynthesis.speak(utterance);
        return;
      }

      const durationMs = Math.min(5000, Math.max(2200, cleanText.length * 24));
      talkTimerRef.current = window.setTimeout(() => {
        setIsTalking(false);
      }, durationMs);
    },
    [voiceEnabled, stopSpeaking, refreshVoices]
  );

  useEffect(() => {
    if (!isOpen) {
      stopSpeaking();
    }
    return () => stopSpeaking();
  }, [isOpen, stopSpeaking]);

  if (!isOpen) return null;

  const runTask = async (task: AuroraAITask, promptText: string) => {
    const cleanPrompt = promptText.trim() || 'General guidance';
    const userMsg: MessageEntry = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await askAuroraAI({
        task,
        prompt: cleanPrompt,
        context: {
          activeMode: user?.activeMode,
          interests: user?.interests,
          skills: user?.freelanceProfile.skills,
        },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: response.reply,
          meta: {
            providerMode: response.providerMode,
            modelLabel: response.modelLabel,
            disclaimer: response.disclaimer,
          },
        },
      ]);
      speakSmoothReply(response.reply);
    } catch (err) {
      const errText =
        err instanceof Error
          ? `Could not reach Aurora AI backend: ${err.message}`
          : 'Aurora AI request failed.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: errText,
        },
      ]);
      speakSmoothReply(errText);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input;
    setInput('');
    void runTask('chat', text);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aurora AI Assistant"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#121622] text-[#EBE2CC] border-l border-cyan-500/25 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Vocals-Only Stage (No baked banner image) */}
        <div className="px-5 py-4 border-b border-cyan-400/20 bg-gradient-to-br from-[#0A1322] via-[#101A2E] to-[#19142B] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-full aurora-celestial-ring p-[2px] flex items-center justify-center ${
                  isTalking ? 'aurora-talking-pulse' : ''
                }`}
              >
                <div className="w-full h-full rounded-full bg-[#09101D] flex items-center justify-center">
                  <Mic className={`w-4 h-4 ${isTalking ? 'text-emerald-300' : 'text-cyan-300'}`} />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display font-extrabold text-sm tracking-wide text-cyan-100">
                    AURORA AI
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {isTalking ? 'SPEAKING' : 'VOCAL READY'}
                  </span>
                </div>
                <p className="text-[11px] text-cyan-300/75 truncate max-w-[200px]">
                  {selectedVoiceName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  setVoiceEnabled(next);
                  if (!next) stopSpeaking();
                }}
                title={voiceEnabled ? 'Mute Aurora vocals' : 'Enable Aurora vocals'}
                aria-label="Toggle Aurora voice"
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                  voiceEnabled
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-black/35 border-white/15 text-slate-400 hover:text-white'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{voiceEnabled ? 'Vocals On' : 'Muted'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Aurora AI"
                className="rounded-lg bg-black/35 border border-white/15 p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Smooth Vocal Waveform Equalizer */}
          <div className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-[#070C17]/80 px-3 py-2">
            <div className="flex items-center gap-[3px] h-7 flex-1">
              {WAVE_HEIGHTS.map((height, idx) => (
                <span
                  key={idx}
                  style={{
                    height: isTalking ? `${height}%` : '20%',
                    animationDelay: `${(idx % 6) * 0.08}s`,
                  }}
                  className={`flex-1 rounded-full transition-all duration-300 ${
                    isTalking
                      ? 'aurora-wave-bar bg-gradient-to-t from-emerald-400 via-cyan-300 to-violet-400'
                      : 'bg-cyan-400/30'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (isTalking) {
                  stopSpeaking();
                } else {
                  speakSmoothReply(
                    messages[messages.length - 1]?.text || 'Hello! How can I assist you today?'
                  );
                }
              }}
              className="rounded-full bg-cyan-500/15 border border-cyan-400/40 px-2.5 py-1 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/25 shrink-0 cursor-pointer"
            >
              {isTalking ? 'Stop Voice' : 'Listen'}
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-4 py-2.5 border-b border-white/10 bg-[#0D111C]">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.task}
                type="button"
                disabled={loading}
                onClick={() => void runTask(action.task, action.samplePrompt)}
                className="rounded-lg border border-cyan-400/25 bg-[#161C2E] px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:border-emerald-400/60 transition cursor-pointer"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#0E1320]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user'
                    ? 'aurora-glow-btn text-white'
                    : 'bg-[#171E30] border border-cyan-400/25 text-[#EBE2CC]'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    <span className="text-[11px] font-bold text-cyan-300">Aurora AI</span>
                    {msg.meta && (
                      <Badge
                        tone={msg.meta.providerMode === 'external-api' ? 'emerald' : 'amber'}
                        className="ml-auto text-[10px]"
                      >
                        {msg.meta.modelLabel}
                      </Badge>
                    )}
                  </div>
                )}
                {msg.text}
                {msg.meta?.disclaimer && (
                  <p className="mt-2 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                    {msg.meta.disclaimer}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3.5 border-t border-cyan-400/20 bg-[#0B101B] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Aurora AI anything..."
            className="flex-1 rounded-xl border border-cyan-400/30 bg-[#141A2B] px-3.5 py-2 text-sm text-[#EBE2CC] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
          />
          <Button type="submit" isLoading={loading} aria-label="Send message">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
