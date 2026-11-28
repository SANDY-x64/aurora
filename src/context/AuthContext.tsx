/**
 * @file src/context/AuthContext.tsx
 * @description Unified authentication, capability mode enabling, and mode-switching context.
 *
 * 1. What this file does:
 *    Maintains the currently authenticated UserAccount, exposes login/register/logout actions,
 *    and implements single-account mode activation (`enableMode`) and switching (`switchMode`).
 * 2. Why this file exists:
 *    Guarantees that switching between Personal, Creator, and Freelance modes preserves
 *    the exact same User ID, followers, following, saved videos, and account settings.
 * 3. Dependencies: `src/services/apiClient.ts`, `src/types/index.ts`.
 * 4. Used by: `ProtectedRoute`, `AppShell`, `AuthPage`, `ProfilePage`, `CreatorStudioPage`, `WorkPage`.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/apiClient';
import type {
  AppMode,
  OnboardingChoice,
  UserAccount,
  VideoCategory,
} from '../types';

export interface RegisterPayload {
  email: string;
  username: string;
  displayName: string;
  password: string;
  initialSelection: OnboardingChoice;
  interests: VideoCategory[];
  bio?: string;
  headline?: string;
  skills?: string[];
}

interface AuthContextValue {
  user: UserAccount | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserAccount>;
  register: (payload: RegisterPayload) => Promise<UserAccount>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  enableMode: (mode: AppMode, switchNow?: boolean) => Promise<UserAccount>;
  switchMode: (mode: AppMode) => Promise<UserAccount>;
  updateProfile: (patch: Record<string, unknown>) => Promise<UserAccount>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: UserAccount }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: RegisterPayload) => {
    const data = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const enableMode = async (mode: AppMode, switchNow = true) => {
    const data = await apiRequest<{ user: UserAccount }>('/api/profile/modes/enable', {
      method: 'POST',
      body: JSON.stringify({ mode, switchNow }),
    });
    setUser(data.user);
    return data.user;
  };

  const switchMode = async (mode: AppMode) => {
    const data = await apiRequest<{ user: UserAccount }>('/api/profile/modes/switch', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
    setUser(data.user);
    return data.user;
  };

  const updateProfile = async (patch: Record<string, unknown>) => {
    const data = await apiRequest<{ user: UserAccount }>('/api/profile/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        enableMode,
        switchMode,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
