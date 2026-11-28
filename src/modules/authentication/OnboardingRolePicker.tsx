/**
 * @file src/modules/authentication/OnboardingRolePicker.tsx
 * @description Visual 4-option onboarding role selector styled with #EBE2CC/#DED6C1/#CFC6B1/#B7B09E + glowing rings.
 */

import { Briefcase, Check, Layers, User, Video } from 'lucide-react';
import { ONBOARDING_OPTIONS } from '../../constants/aurora';
import type { OnboardingChoice } from '../../types';

const ICONS: Record<OnboardingChoice, typeof User> = {
  casual: User,
  creator: Video,
  freelancer: Briefcase,
  creator_freelancer: Layers,
};

interface OnboardingRolePickerProps {
  selected: OnboardingChoice;
  onSelect: (choice: OnboardingChoice) => void;
}

export function OnboardingRolePicker({ selected, onSelect }: OnboardingRolePickerProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {ONBOARDING_OPTIONS.map((option) => {
        const Icon = ICONS[option.id];
        const isSelected = selected === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
            aria-pressed={isSelected}
            className={`text-left rounded-2xl border p-4 transition cursor-pointer ${
              isSelected
                ? 'border-pink-500 bg-[#EBE2CC] dark:bg-[#24201C] ring-2 ring-pink-500/35 shadow-[0_8px_24px_-8px_rgba(236,72,153,0.3)]'
                : 'border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/60 dark:bg-[#141210]/70 hover:bg-[#EBE2CC]/70'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    isSelected
                      ? 'aurora-glow-btn text-white'
                      : 'bg-[#DED6C1] dark:bg-[#2B2621] text-[#1F1B16] dark:text-[#EBE2CC]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-sm">{option.title}</span>
              </div>
              {isSelected && (
                <span className="w-5 h-5 rounded-full aurora-glow-btn text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
            <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] mb-2.5">
              {option.subtitle}
            </p>
            <ul className="space-y-1">
              {option.highlights.map((h) => (
                <li
                  key={h}
                  className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}
