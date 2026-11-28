/**
 * @file src/components/common/Button.tsx
 * @description Reusable accessible Button primitive with glowing Aurora gradient & warm stone variants.
 */

import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'aurora-glow-btn text-white border border-white/20',
  secondary:
    'aurora-work-glow text-white border border-white/20',
  outline:
    'bg-[#EBE2CC]/80 dark:bg-[#24201C] border border-[#B7B09E] dark:border-[#3D362E] text-[#1F1B16] dark:text-[#EBE2CC] hover:bg-[#CFC6B1] dark:hover:bg-[#2B2621]',
  ghost:
    'bg-transparent text-[#5C5549] dark:text-[#B7B09E] hover:bg-[#CFC6B1]/70 dark:hover:bg-[#2B2621]',
  danger:
    'bg-rose-600 hover:bg-rose-500 text-white border border-rose-500/30 shadow-sm',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2 text-sm rounded-xl',
  lg: 'px-5 py-2.5 text-sm rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? 'Working...' : children}
    </button>
  );
}
