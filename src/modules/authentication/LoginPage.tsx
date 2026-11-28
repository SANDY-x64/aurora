/**
 * @file src/modules/authentication/LoginPage.tsx
 * @description Dedicated Login page modeled after Instagram's clean sign-in stack + Fiverr/Insta dual showcase.
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Heart,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Video,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { AuroraLogo } from '../../components/common/AuroraLogo';
import { Card } from '../../components/common/Card';
import { FormField, INPUT_CLASSES } from '../../components/forms/FormField';
import { apiRequest } from '../../services/apiClient';
import type { OnboardingChoice } from '../../types';

interface DemoAccountInfo {
  id: string;
  email: string;
  username: string;
  displayName: string;
  initialSelection: OnboardingChoice;
}

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ accounts: DemoAccountInfo[] }>('/api/users/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back to Aurora!', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, 'AuroraDemo123!');
      showToast('Signed into demonstration account.', 'info');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen aurora-glow-backdrop text-[#1F1B16] dark:text-[#EBE2CC] flex flex-col">
      {/* Top Minimal Brand Bar */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/login" className="flex items-center gap-2.5">
          <AuroraLogo size="md" />
          <span className="font-display font-extrabold text-xl tracking-tight">Aurora</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            to="/register"
            className="text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/80 dark:bg-[#1D1A17] hover:bg-[#CFC6B1] transition"
          >
            Create Account
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/80 dark:bg-[#1D1A17] p-2 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Split Stage: Insta + Fiverr Base Preview + Dedicated Login Card */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Visual Showcase (Instagram Reels + Fiverr Talent Card) */}
        <section className="hidden lg:flex lg:col-span-6 flex-col gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B7B09E] bg-[#DED6C1]/90 dark:bg-[#1D1A17] px-3 py-1 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
              Social Reels + Freelance Marketplace · One Login
            </span>
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
              Instagram-style discovery meets Fiverr-style opportunity.
            </h1>
            <p className="text-sm text-[#5C5549] dark:text-[#B7B09E] max-w-lg leading-relaxed">
              Sign in once to watch timed 5/15/30-minute video sessions, publish in Creator Studio, or collaborate on freelance projects—all without separate accounts.
            </p>
          </div>

          {/* Dual Mockup Cards */}
          <div className="relative grid grid-cols-12 gap-4 items-center pt-2">
            {/* Insta-inspired Reel Preview */}
            <div className="col-span-6 rounded-3xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1] dark:bg-[#1D1A17] p-3.5 shadow-xl aurora-glow-hover">
              <div className="rounded-2xl bg-gradient-to-br from-[#2B241D] via-[#4A3832] to-[#1F1B16] text-[#EBE2CC] p-4 h-64 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-white/15 font-semibold">
                    REELS · STUDY
                  </span>
                  <Video className="w-4 h-4 text-amber-300" />
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full aurora-glow-ring p-[1.5px]">
                        <div className="w-full h-full rounded-full bg-[#1F1B16] flex items-center justify-center text-[10px] font-bold">
                          AR
                        </div>
                      </div>
                      <span className="text-xs font-bold">@alex.rivera</span>
                    </div>
                    <p className="text-[11px] text-[#EBE2CC]/85">
                      60s Space & Design Breakdowns
                    </p>
                  </div>

                  {/* Insta-style right vertical action rail */}
                  <div className="flex flex-col items-center gap-2.5 text-[#EBE2CC]">
                    <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
                    <MessageCircle className="w-4 h-4" />
                    <Bookmark className="w-4 h-4 text-amber-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Fiverr-inspired Gig / Talent Preview */}
            <div className="col-span-6 rounded-3xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1] dark:bg-[#24201C] p-4 shadow-xl aurora-glow-hover space-y-3">
              <div className="h-24 rounded-2xl aurora-work-glow p-3 flex flex-col justify-between text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-full w-fit">
                  Aurora Work · Gig
                </span>
                <span className="font-display font-bold text-sm">
                  UI/UX & React Design Systems
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full aurora-glow-ring p-[1.5px]">
                    <div className="w-full h-full rounded-full bg-[#EBE2CC] text-[#1F1B16] flex items-center justify-center text-[10px] font-bold">
                      MC
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold">Maya Chen</div>
                    <div className="text-[10px] text-[#5C5549] dark:text-[#B7B09E] flex items-center gap-0.5">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      Available · 5 yrs
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold">From $55/hr</span>
              </div>

              <div className="flex flex-wrap gap-1">
                {['Figma', 'React', 'Tailwind'].map((s) => (
                  <span
                    key={s}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Clean Insta-style Separate Login Stack */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto space-y-4">
          <Card padding="lg" className="space-y-5 shadow-xl">
            <div className="text-center space-y-1.5">
              <div className="flex justify-center mb-2">
                <AuroraLogo size="lg" talking />
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight">
                Sign in to Aurora
              </h2>
              <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                One account for Social Reels, Creator Studio & Freelancing
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <FormField label="Email or Username" htmlFor="login-email">
                <input
                  id="login-email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya.chen or you@example.com"
                  className={INPUT_CLASSES}
                />
              </FormField>

              <FormField label="Password" htmlFor="login-password">
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={INPUT_CLASSES}
                />
              </FormField>

              <Button type="submit" size="lg" isLoading={submitting} className="w-full">
                Log In
              </Button>
            </form>

            {/* OR Divider */}
            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E]">
              <div className="flex-1 h-px bg-[#B7B09E] dark:bg-[#3D362E]" />
              <span>or quick demo sign-in</span>
              <div className="flex-1 h-px bg-[#B7B09E] dark:bg-[#3D362E]" />
            </div>

            {/* Demo Account Shortcuts */}
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleQuickDemo(acc.email)}
                  className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/90 dark:bg-[#141210] px-3 py-2 text-left hover:border-pink-500/70 transition cursor-pointer"
                >
                  <div className="text-xs font-bold truncate flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                    {acc.displayName}
                  </div>
                  <div className="text-[10px] text-[#5C5549] dark:text-[#B7B09E] capitalize truncate">
                    {acc.initialSelection.replace('_', ' + ')}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Insta-style Secondary Register Card */}
          <Card padding="md" className="text-center text-sm">
            <span className="text-[#5C5549] dark:text-[#B7B09E]">Don&apos;t have an account? </span>
            <Link
              to="/register"
              className="font-bold bg-gradient-to-r from-indigo-600 via-pink-600 to-amber-600 bg-clip-text text-transparent hover:underline"
            >
              Sign up for Aurora
            </Link>
          </Card>

          <div className="flex items-center justify-center gap-4 text-[11px] text-[#5C5549] dark:text-[#B7B09E]">
            <span className="inline-flex items-center gap-1">
              <Video className="w-3.5 h-3.5" /> Reels & Discovery
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" /> Freelance Work
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
