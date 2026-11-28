/**
 * @file src/app/routes/AppRoutes.tsx
 * @description Social-first route table:
 *              /login, /register, / (Home), /reels (Reels), /messages (Friend/Work/Professional),
 *              /create (Top Creator button), /explore (Search), /profile (Profile).
 */

import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AppShell } from '../../components/layouts/AppShell';
import { LoginPage } from '../../modules/authentication/LoginPage';
import { RegisterPage } from '../../modules/authentication/RegisterPage';
import { SocialHomePage } from '../../modules/discovery/SocialHomePage';
import { HomeFeedPage } from '../../modules/discovery/HomeFeedPage';
import { ExplorePage } from '../../modules/discovery/ExplorePage';
import { CreatorStudioPage } from '../../modules/creator/CreatorStudioPage';
import { MessagesPage } from '../../modules/messages/MessagesPage';
import { WorkPage } from '../../modules/freelancing/WorkPage';
import { ProfilePage } from '../../modules/profile/ProfilePage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center aurora-glow-backdrop text-sm text-[#5C5549]">
        Loading Aurora session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

export function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <RegisterPage />}
      />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <SocialHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reels"
        element={
          <ProtectedRoute>
            <HomeFeedPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/explore"
        element={
          <ProtectedRoute>
            <ExplorePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages"
        element={
          <ProtectedRoute>
            <MessagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/create"
        element={
          <ProtectedRoute>
            <CreatorStudioPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/work"
        element={
          <ProtectedRoute>
            <WorkPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
