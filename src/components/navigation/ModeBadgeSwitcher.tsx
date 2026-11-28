/**
 * @file src/components/navigation/ModeBadgeSwitcher.tsx
 * @description Quick active-mode indicator and switcher styled with #CFC6B1 / #EBE2CC and glowing gradient.
 */

import { Sparkles, User, Video, Briefcase } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { AppMode } from '../../types';

const MODE_LABELS: Record<AppMode, { label: string; icon: typeof User }> = {
  personal: { label: 'Personal', icon: User },
  creator: { label: 'Creator', icon: Video },
  freelance: { label: 'Freelance', icon: Briefcase },
};

export function ModeBadgeSwitcher({ compact = false }: { compact?: boolean }) {
  const { user, switchMode } = useAuth();
  const { showToast } = useToast();

  if (!user) return null;

  const handleSwitch = async (mode: AppMode) => {
    if (mode === user.activeMode) return;
    try {
      await switchMode(mode);
      showToast(`Switched to ${MODE_LABELS[mode].label} Mode (same account).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to switch mode.', 'error');
    }
  };

  return (
    <div
      className="flex items-center gap-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/85 dark:bg-[#24201C] p-1"
      aria-label="Active account mode"
    >
      {user.enabledModes.map((mode) => {
        const meta = MODE_LABELS[mode];
        const Icon = meta.icon;
        const active = user.activeMode === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => void handleSwitch(mode)}
            title={`Switch to ${meta.label} Mode`}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              active
                ? mode === 'freelance'
                  ? 'aurora-work-glow text-white'
                  : 'aurora-glow-btn text-white'
                : 'text-[#5C5549] dark:text-[#B7B09E] hover:text-[#1F1B16] dark:hover:text-[#EBE2CC]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {!compact && <span>{meta.label}</span>}
          </button>
        );
      })}
      {user.enabledModes.length === 1 && !compact && (
        <span className="hidden xl:inline-flex items-center gap-1 px-2 text-[11px] text-[#5C5549] dark:text-[#B7B09E]">
          <Sparkles className="w-3 h-3 text-pink-500" />
          More in Profile
        </span>
      )}
    </div>
  );
}
