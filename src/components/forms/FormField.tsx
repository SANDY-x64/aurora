/**
 * @file src/components/forms/FormField.tsx
 * @description Reusable accessible form field wrapper styled for Aurora's warm palette.
 */

import React from 'react';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string | null;
  helper?: string;
  children: React.ReactNode;
}

export function FormField({ label, htmlFor, error, helper, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-[#1F1B16] dark:text-[#EBE2CC]"
      >
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
      {!error && helper && (
        <p className="text-[11px] text-[#5C5549] dark:text-[#B7B09E]">{helper}</p>
      )}
    </div>
  );
}

export const INPUT_CLASSES =
  'w-full rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] px-3.5 py-2.5 text-sm text-[#1F1B16] dark:text-[#EBE2CC] placeholder-[#5C5549]/70 dark:placeholder-[#B7B09E]/60 focus:outline-none focus:ring-2 focus:ring-pink-500/35 focus:border-indigo-500 transition';
