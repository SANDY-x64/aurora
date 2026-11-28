/**
 * @file src/components/common/Card.tsx
 * @description Warm sandstone/ivory surface card container with subtle glowing depth.
 */

import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PAD_MAP = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({ padding = 'md', className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#B7B09E]/80 dark:border-[#3D362E] bg-[#DED6C1]/90 dark:bg-[#1D1A17]/95 backdrop-blur-sm shadow-[0_8px_28px_-12px_rgba(72,58,38,0.18)] ${PAD_MAP[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
