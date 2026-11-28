/**
 * @file src/app/providers/AppProviders.tsx
 * @description Composes global React context providers (Theme, Toast, Auth, Router).
 * Uses HashRouter on static GitHub Pages builds so refreshing subroutes never returns 404.
 */

import React from 'react';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { ThemeProvider } from '../../context/ThemeContext';
import { ToastProvider } from '../../context/ToastContext';
import { AuthProvider } from '../../context/AuthContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const isGhPages = import.meta.env.VITE_GH_PAGES === 'true';
  const RouterComponent = isGhPages ? HashRouter : BrowserRouter;

  return (
    <RouterComponent>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </RouterComponent>
  );
}
