/**
 * @file src/components/layouts/AppShell.tsx
 * @description Social-first layout shell:
 *              - Clean Top Header (no search bar): Brand + Creator button + Mode switcher + Theme + AI
 *              - Below-Center Search Bar (sticky bottom-center pill on desktop, center Search tab on mobile)
 *              - Main Nav: Home, Reels, Messages, Profile (with Search in center on mobile)
 */

import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Clapperboard,
  Home,
  Lock,
  MessageCircle,
  Moon,
  PlusSquare,
  Search,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ModeBadgeSwitcher } from '../navigation/ModeBadgeSwitcher';
import { AuroraLogo } from '../common/AuroraLogo';
import { AuroraAIDrawer } from '../../modules/assistant/AuroraAIDrawer';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isReelsPage = location.pathname === '/reels';
  const [searchTerm, setSearchTerm] = useState('');
  const [aiOpen, setAiOpen] = useState(false);

  const creatorEnabled = Boolean(user?.enabledModes.includes('creator'));
  const isFreelanceActive = user?.activeMode === 'freelance';
  const messagesOrWorkLabel = isFreelanceActive ? 'Work' : 'Messages';
  const MessagesOrWorkIcon = isFreelanceActive ? Briefcase : MessageCircle;

  const sidebarNavItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/reels', label: 'Reels', icon: Clapperboard },
    { to: '/messages', label: messagesOrWorkLabel, icon: MessagesOrWorkIcon },
    { to: '/profile', label: 'Profile', icon: UserIcon },
  ];

  const mobileNavItems = [
    { to: '/', label: 'Home', icon: Home, isCenter: false },
    { to: '/reels', label: 'Reels', icon: Clapperboard, isCenter: false },
    { to: '/explore', label: 'Search', icon: Search, isCenter: true },
    { to: '/messages', label: messagesOrWorkLabel, icon: MessagesOrWorkIcon, isCenter: false },
    { to: '/profile', label: 'Profile', icon: UserIcon, isCenter: false },
  ];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  return (
    <div className="min-h-screen flex aurora-glow-backdrop text-[#1F1B16] dark:text-[#EBE2CC]">
      {/* Desktop & Laptop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/90 dark:bg-[#1D1A17]/95 backdrop-blur-md px-4 py-5 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <AuroraLogo size="md" />
          <div>
            <div className="font-display font-extrabold text-base tracking-tight leading-none">
              Aurora
            </div>
            <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] mt-0.5">
              Social · Reels · Messages
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
          {sidebarNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#EBE2CC] dark:bg-[#24201C] border border-[#B7B09E] dark:border-[#3D362E] shadow-[0_6px_18px_-8px_rgba(236,72,153,0.35)] text-[#1F1B16] dark:text-[#EBE2CC]'
                      : 'text-[#5C5549] dark:text-[#B7B09E] hover:bg-[#CFC6B1]/70 dark:hover:bg-[#2B2621] hover:text-[#1F1B16] dark:hover:text-[#EBE2CC]'
                  }`
                }
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#B7B09E] dark:border-[#3D362E] space-y-3">
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="w-full flex items-center justify-between rounded-xl border border-cyan-400/35 bg-gradient-to-r from-[#0F212B] via-[#132A3A] to-[#221A3A] hover:brightness-110 px-3 py-2 text-sm font-semibold text-cyan-100 shadow-[0_6px_20px_-6px_rgba(6,182,212,0.45)] transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <AuroraLogo size="xs" />
              <span>Aurora AI</span>
            </span>
            <span className="text-[9px] uppercase tracking-wider bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-1.5 py-0.5 rounded-md">
              Online
            </span>
          </button>

          {user && (
            <div className="flex items-center gap-2.5 px-2 py-1.5">
              <div className="w-9 h-9 rounded-full aurora-glow-ring p-[2px] shrink-0">
                <div
                  className="w-full h-full rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.displayName.slice(0, 2).toUpperCase()}
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{user.displayName}</p>
                <p className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] truncate">
                  @{user.username}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Utility Header (No Search Bar — Creator button at top) */}
        <header className="sticky top-0 z-30 border-b border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/90 dark:bg-[#1D1A17]/90 backdrop-blur-md px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="lg:hidden">
                <AuroraLogo size="sm" />
              </div>
              <span className="font-display font-extrabold text-base lg:hidden">Aurora</span>
              <span className="hidden lg:inline text-xs font-semibold text-[#5C5549] dark:text-[#B7B09E]">
                One Account · Social Discovery &amp; Work
              </span>
            </Link>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              <Link
                to="/create"
                title={creatorEnabled ? 'Open Creator Studio' : 'Activate Creator Studio'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] hover:bg-[#CFC6B1] dark:hover:bg-[#2B2621] px-3 py-2 text-xs font-bold transition shadow-xs"
              >
                <PlusSquare className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                <span>Creator</span>
                {!creatorEnabled && <Lock className="w-3 h-3 text-[#5C5549]" />}
              </Link>

              <div className="hidden md:block">
                <ModeBadgeSwitcher />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] p-2 text-[#1F1B16] dark:text-[#EBE2CC] hover:bg-[#CFC6B1] transition cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setAiOpen(true)}
                aria-label="Open Aurora AI Assistant"
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#0F212B] px-2.5 py-1.5 text-xs font-semibold text-cyan-100 shadow-xs transition cursor-pointer"
              >
                <AuroraLogo size="xs" />
                <span className="hidden sm:inline">Aurora AI</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`flex-1 flex flex-col ${
            isReelsPage
              ? 'px-2 sm:px-6 py-2 pb-16 lg:py-3 lg:pb-4'
              : 'px-4 sm:px-6 py-5 pb-24 lg:pb-6'
          }`}
        >
          <div className="max-w-6xl w-full mx-auto flex-1">{children}</div>

          {/* Below-Center Search Bar (Desktop & Tablet dock centered at bottom) */}
          {!isReelsPage && (
            <div className="hidden lg:block sticky bottom-4 z-20 mt-6 pointer-events-none">
              <form
                onSubmit={handleGlobalSearch}
                className="pointer-events-auto max-w-md mx-auto relative rounded-full border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/95 dark:bg-[#1D1A17]/95 backdrop-blur-md shadow-[0_12px_32px_-8px_rgba(236,72,153,0.3)] flex items-center px-4 py-1.5"
              >
                <Search className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0 mr-2.5" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search reels, creators, or gigs..."
                  aria-label="Search Aurora"
                  className="w-full bg-transparent text-sm text-[#1F1B16] dark:text-[#EBE2CC] placeholder-[#5C5549]/80 focus:outline-none py-1"
                />
                <button
                  type="submit"
                  className="ml-2 rounded-full aurora-glow-btn px-3.5 py-1 text-xs font-bold text-white shrink-0 cursor-pointer"
                >
                  Go
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation (Search centered in the middle!) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/95 dark:bg-[#1D1A17]/95 backdrop-blur-md px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto items-center">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  item.isCenter
                    ? `flex flex-col items-center justify-center rounded-2xl py-1.5 text-[11px] font-bold transition ${
                        isActive
                          ? 'aurora-glow-btn text-white'
                          : 'aurora-glow-ring p-[1.5px] text-[#1F1B16] dark:text-[#EBE2CC]'
                      }`
                    : `flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-semibold transition ${
                        isActive
                          ? 'text-[#1F1B16] dark:text-[#EBE2CC] bg-[#EBE2CC] dark:bg-[#24201C] border border-[#B7B09E]/80'
                          : 'text-[#5C5549] dark:text-[#B7B09E]'
                      }`
                }
              >
                {item.isCenter ? (
                  <span className="w-full flex flex-col items-center justify-center rounded-[14px] bg-[#EBE2CC] dark:bg-[#141210] py-1">
                    <Icon className="w-4.5 h-4.5 text-pink-600 dark:text-pink-400" />
                    <span className="text-[10px] font-bold">{item.label}</span>
                  </span>
                ) : (
                  <>
                    <Icon className="w-5 h-5" />
                    <span className="mt-0.5">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Aurora AI Slide-Over Drawer */}
      <AuroraAIDrawer isOpen={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
