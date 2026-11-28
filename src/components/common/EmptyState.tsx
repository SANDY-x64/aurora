/**
 * @file src/components/common/EmptyState.tsx
 * @description Reusable empty-state placeholder with optional call-to-action.
 */

import React from 'react';
import { Card } from './Card';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="text-center py-10 px-6 flex flex-col items-center">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}
