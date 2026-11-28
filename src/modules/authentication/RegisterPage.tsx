/**
 * @file src/modules/authentication/RegisterPage.tsx
 * @description Dedicated Registration & 4-Role Unified Onboarding page (separate from /login).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Sparkles, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { FormField, INPUT_CLASSES } from '../../components/forms/FormField';
import { OnboardingRolePicker } from './OnboardingRolePicker';
import { VIDEO_CATEGORIES } from '../../constants/aurora';
import { validateEmail, validatePassword, validateUsername } from '../../utils/validation';
import type { OnboardingChoice, VideoCategory } from '../../types';

export function RegisterPage() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<OnboardingChoice>('casual');
  const [interests, setInterests] = useState<VideoCategory[]>(['Technology', 'Study']);
  const [headline, setHeadline] = useState('');
  const [skillsRaw, setSkillsRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleInterest = (cat: VideoCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailErr = validateEmail(email);
    const userErr = validateUsername(username);
    const passErr = validatePassword(password);
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (emailErr || userErr || passErr) {
      setError(emailErr || userErr || passErr);
      return;
    }

    setSubmitting(true);
    try {
      const skills = skillsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await register({
        email,
        username,
        displayName,
        password,
        initialSelection: role,
        interests,
        headline,
        skills,
      });
      showToast('Aurora account created! Switch or activate modes anytime.', 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen aurora-glow-backdrop text-[#1F1B16] dark:text-[#EBE2CC] flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link to="/login" className="flex items-center gap-2 text-sm font-semibold hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Log In
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#DED6C1]/80 dark:bg-[#1D1A17] p-2 cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-4 pb-12 space-y-4">
        <Card padding="lg" className="space-y-6 shadow-xl">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B7B09E] bg-[#EBE2CC] dark:bg-[#141210] px-3 py-1 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
              Unified Single-Account Onboarding
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Create your Aurora account
            </h1>
            <p className="text-xs sm:text-sm text-[#5C5549] dark:text-[#B7B09E]">
              Start as a Casual Viewer, Creator, Freelancer, or both—your account can unlock new modes anytime.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400 bg-rose-500/10 px-4 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" htmlFor="reg-name">
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Priya Nair"
                  className={INPUT_CLASSES}
                />
              </FormField>

              <FormField label="Username" htmlFor="reg-username">
                <input
                  id="reg-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., priya.nair"
                  className={INPUT_CLASSES}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Email" htmlFor="reg-email">
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className={INPUT_CLASSES}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="reg-password"
                helper="Minimum 8 characters (salted scrypt hash)"
              >
                <input
                  id="reg-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={INPUT_CLASSES}
                />
              </FormField>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E]">
                  1. Starting Experience
                </span>
                <span className="text-[11px] font-semibold text-pink-600 dark:text-pink-400">
                  All 4 share one User ID
                </span>
              </div>
              <OnboardingRolePicker selected={role} onSelect={setRole} />
            </div>

            {(role === 'freelancer' || role === 'creator_freelancer') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#CFC6B1]/60 dark:bg-[#141210]/60 border border-[#B7B09E] dark:border-[#3D362E]">
                <FormField label="Fiverr-style Gig Headline" htmlFor="reg-headline">
                  <input
                    id="reg-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g., React & Brand Designer"
                    className={INPUT_CLASSES}
                  />
                </FormField>
                <FormField label="Core Skills (comma separated)" htmlFor="reg-skills">
                  <input
                    id="reg-skills"
                    type="text"
                    value={skillsRaw}
                    onChange={(e) => setSkillsRaw(e.target.value)}
                    placeholder="Figma, React, Video Editing"
                    className={INPUT_CLASSES}
                  />
                </FormField>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E]">
                2. Discovery Interests
              </span>
              <div className="flex flex-wrap gap-2">
                {VIDEO_CATEGORIES.map((cat) => {
                  const active = interests.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleInterest(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'aurora-glow-btn text-white border-transparent'
                          : 'bg-[#EBE2CC] dark:bg-[#141210] text-[#1F1B16] dark:text-[#EBE2CC] border-[#B7B09E] dark:border-[#3D362E]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button type="submit" size="lg" isLoading={submitting} className="w-full">
              Create Unified Aurora Account
            </Button>
          </form>
        </Card>

        <Card padding="md" className="text-center text-sm">
          <span className="text-[#5C5549] dark:text-[#B7B09E]">Already have an account? </span>
          <Link to="/login" className="font-bold text-indigo-700 dark:text-indigo-400 hover:underline">
            Log in
          </Link>
        </Card>
      </main>
    </div>
  );
}
