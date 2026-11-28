/**
 * @file src/modules/freelancing/WorkPage.tsx
 * @description Fiverr-modeled Freelancing Marketplace (Seller/Freelancer, Buyer/Client, & Gig/Talent Catalog).
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle,
  Clock,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/apiClient';
import { askAuroraAI } from '../../services/auroraAiService';
import { PROJECT_CATEGORIES } from '../../constants/aurora';
import { formatRelativeTime } from '../../utils/formatters';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { FormField, INPUT_CLASSES } from '../../components/forms/FormField';
import type {
  FreelanceProject,
  ProjectApplication,
  ProjectCategory,
  UserAccount,
  WorkMessage,
} from '../../types';

export function WorkPage() {
  const { user, enableMode } = useAuth();
  const { showToast } = useToast();

  const isFreelanceEnabled = Boolean(user?.enabledModes.includes('freelance'));

  const [perspective, setPerspective] = useState<'freelancer' | 'client' | 'talent'>('freelancer');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const [projects, setProjects] = useState<FreelanceProject[]>([]);
  const [myApplications, setMyApplications] = useState<ProjectApplication[]>([]);
  const [freelancers, setFreelancers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProject, setSelectedProject] = useState<FreelanceProject | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedRate, setProposedRate] = useState('500');
  const [estimatedDuration, setEstimatedDuration] = useState('2 weeks');
  const [submittingApp, setSubmittingApp] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState<ProjectCategory>('Web development');
  const [newSkills, setNewSkills] = useState('React, TypeScript');
  const [newBudgetType, setNewBudgetType] = useState<'fixed' | 'hourly'>('fixed');
  const [newBudgetMin, setNewBudgetMin] = useState('400');
  const [newBudgetMax, setNewBudgetMax] = useState('900');
  const [newTimeline, setNewTimeline] = useState('2 weeks');

  const [reviewProject, setReviewProject] = useState<FreelanceProject | null>(null);
  const [projectApps, setProjectApps] = useState<ProjectApplication[]>([]);

  const [threadApp, setThreadApp] = useState<ProjectApplication | null>(null);
  const [messages, setMessages] = useState<WorkMessage[]>([]);
  const [msgInput, setMsgInput] = useState('');

  const [selectedTalent, setSelectedTalent] = useState<UserAccount | null>(null);

  const loadWorkData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (searchTerm.trim()) params.set('search', searchTerm.trim());

      const [projRes, appRes, talRes] = await Promise.all([
        apiRequest<{ projects: FreelanceProject[] }>(`/api/projects?${params.toString()}`),
        apiRequest<{ applications: ProjectApplication[] }>('/api/applications/mine'),
        apiRequest<{ freelancers: UserAccount[] }>(
          `/api/users/freelancers?search=${encodeURIComponent(searchTerm.trim())}`
        ),
      ]);
      setProjects(projRes.projects);
      setMyApplications(appRes.applications);
      setFreelancers(talRes.freelancers);
    } catch {
      showToast('Failed to load Aurora Work data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, searchTerm, showToast]);

  useEffect(() => {
    void loadWorkData();
  }, [loadWorkData]);

  const handleActivateFreelance = async () => {
    try {
      await enableMode('freelance', true);
      showToast('Freelance Mode activated on your existing account!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not enable Freelance Mode.', 'error');
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSubmittingApp(true);
    try {
      await apiRequest(`/api/projects/${selectedProject.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({
          coverLetter,
          proposedRate: Number(proposedRate) || selectedProject.budgetMin,
          estimatedDuration,
        }),
      });
      showToast('Application submitted!', 'success');
      setSelectedProject(null);
      setCoverLetter('');
      await loadWorkData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit application.', 'error');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleAiProposalDraft = async () => {
    if (!selectedProject) return;
    try {
      const res = await askAuroraAI({
        task: 'draft_proposal',
        prompt: selectedProject.description,
        context: {
          activeMode: 'freelance',
          projectTitle: selectedProject.title,
          skills: user?.freelanceProfile.skills,
        },
      });
      setCoverLetter(res.reply);
      showToast('Proposal draft inserted (Local Heuristic Mode).', 'info');
    } catch {
      showToast('Could not generate draft.', 'error');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          description: newDesc,
          category: newCat,
          requiredSkills: newSkills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          budgetType: newBudgetType,
          budgetMin: Number(newBudgetMin),
          budgetMax: Number(newBudgetMax),
          timeline: newTimeline,
        }),
      });
      showToast('Project listing created!', 'success');
      setCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      await loadWorkData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create project.', 'error');
    }
  };

  const handleOpenReviewApps = async (project: FreelanceProject) => {
    setReviewProject(project);
    try {
      const res = await apiRequest<{ applications: ProjectApplication[] }>(
        `/api/projects/${project.id}/applications`
      );
      setProjectApps(res.applications);
    } catch {
      showToast('Could not load applications.', 'error');
    }
  };

  const handleUpdateAppStatus = async (
    appId: string,
    status: 'shortlisted' | 'accepted' | 'declined'
  ) => {
    try {
      await apiRequest(`/api/applications/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setProjectApps((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      showToast(`Application marked as ${status}.`, 'success');
      await loadWorkData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleOpenMessages = async (app: ProjectApplication) => {
    setThreadApp(app);
    try {
      const res = await apiRequest<{ messages: WorkMessage[] }>(
        `/api/applications/${app.id}/messages`
      );
      setMessages(res.messages);
    } catch {
      showToast('Unable to load message thread.', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadApp || !msgInput.trim()) return;
    try {
      const res = await apiRequest<{ message: WorkMessage }>(
        `/api/applications/${threadApp.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ body: msgInput }),
        }
      );
      setMessages((prev) => [...prev, res.message]);
      setMsgInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    }
  };

  const myClientListings = projects.filter((p) => p.clientId === user?.id);

  return (
    <div className="space-y-6">
      {/* Fiverr-inspired Marketplace Header + Buyer/Seller Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="emerald">Aurora Work · Fiverr-Style Marketplace</Badge>
          <h1 className="font-display text-2xl font-extrabold mt-1">
            Find talent, post briefs &amp; deliver projects
          </h1>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#CFC6B1]/80 dark:bg-[#24201C] p-1">
          {[
            { id: 'freelancer', label: 'Seller / Find Work' },
            { id: 'talent', label: `Browse Gigs (${freelancers.length})` },
            { id: 'client', label: `Buyer / My Briefs (${myClientListings.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPerspective(item.id as typeof perspective)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                perspective === item.id
                  ? 'aurora-work-glow text-white'
                  : 'text-[#5C5549] dark:text-[#B7B09E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {!isFreelanceEnabled && perspective === 'freelancer' && (
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-emerald-600/40">
          <div>
            <h2 className="font-display font-bold text-sm">
              Ready to offer services or apply to briefs?
            </h2>
            <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] mt-0.5">
              Activate Freelance Mode on your existing Aurora account without losing your followers or saved reels.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void handleActivateFreelance()}>
            <Sparkles className="w-3.5 h-3.5" />
            Activate Freelance Mode
          </Button>
        </Card>
      )}

      {/* Search & Fiverr Service Category Strip */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#5C5549] dark:text-[#B7B09E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                perspective === 'talent'
                  ? 'Search freelancers by skill or gig headline...'
                  : 'Search project briefs by skill or keyword...'
              }
              className="w-full rounded-xl border border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC] dark:bg-[#141210] pl-9 pr-3 py-2 text-sm"
            />
          </div>

          {perspective === 'client' && (
            <Button variant="secondary" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Post Buyer Brief
            </Button>
          )}
        </div>

        {perspective === 'freelancer' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {['All', ...PROJECT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border shrink-0 transition cursor-pointer ${
                  categoryFilter === cat
                    ? 'aurora-work-glow text-white border-transparent'
                    : 'bg-[#DED6C1] dark:bg-[#1D1A17] text-[#1F1B16] dark:text-[#EBE2CC] border-[#B7B09E] dark:border-[#3D362E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* VIEW 1: FREELANCER / SELLER OPPORTUNITIES */}
      {perspective === 'freelancer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="font-display font-bold text-base">Active Buyer Briefs</h2>
            {loading ? (
              <Card className="py-10 text-center text-sm text-[#5C5549]">Loading projects...</Card>
            ) : projects.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="w-6 h-6" />}
                title="No matching projects"
                description="Try selecting a different service category or clearing your search."
              />
            ) : (
              projects.map((proj) => (
                <Card key={proj.id} className="space-y-3 aurora-glow-hover">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <Badge tone="indigo">{proj.category}</Badge>
                        <Badge tone={proj.status === 'open' ? 'emerald' : 'neutral'}>
                          {proj.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <h3 className="font-display font-bold text-lg">{proj.title}</h3>
                      <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                        Buyer: {proj.clientName} (@{proj.clientUsername}) ·{' '}
                        {formatRelativeTime(proj.createdAt)}
                      </p>
                    </div>
                    <div className="text-right rounded-xl bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] px-3 py-1.5">
                      <div className="font-display font-extrabold text-sm">
                        ${proj.budgetMin}–${proj.budgetMax}
                        {proj.budgetType === 'hourly' ? '/hr' : ' fixed'}
                      </div>
                      <div className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] flex items-center justify-end gap-1">
                        <Clock className="w-3 h-3" /> {proj.timeline}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#5C5549] dark:text-[#B7B09E] leading-relaxed">
                    {proj.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#B7B09E] dark:border-[#3D362E]">
                    <div className="flex flex-wrap gap-1.5">
                      {proj.requiredSkills.map((skill) => (
                        <Badge key={skill} tone="neutral">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    {proj.clientId === user?.id ? (
                      <span className="text-xs font-semibold text-[#5C5549]">Your Listing</span>
                    ) : proj.hasApplied ? (
                      <Badge tone="emerald">
                        <CheckCircle className="w-3 h-3" />
                        Applied
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={proj.status !== 'open'}
                        onClick={() => {
                          if (!isFreelanceEnabled) {
                            showToast('Activate Freelance Mode above to apply.', 'info');
                            return;
                          }
                          setSelectedProject(proj);
                          setProposedRate(String(proj.budgetMin));
                        }}
                      >
                        Submit Proposal
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display font-bold text-base">
              My Proposals ({myApplications.length})
            </h2>
            {myApplications.length === 0 ? (
              <Card className="text-xs text-[#5C5549] py-8 text-center">
                You have not applied to any projects yet.
              </Card>
            ) : (
              <div className="space-y-3">
                {myApplications.map((app) => (
                  <Card key={app.id} padding="sm" className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm">{app.projectTitle}</h3>
                      <Badge
                        tone={
                          app.status === 'accepted'
                            ? 'emerald'
                            : app.status === 'shortlisted'
                              ? 'sky'
                              : app.status === 'declined'
                                ? 'rose'
                                : 'amber'
                        }
                      >
                        {app.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">
                      Offer: ${app.proposedRate} · {app.estimatedDuration}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => void handleOpenMessages(app)}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Client Messages
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: FIVERR-STYLE GIG / TALENT CATALOG */}
      {perspective === 'talent' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {freelancers.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="No freelancers matched"
              description="Try searching a different skill or keyword."
            />
          ) : (
            freelancers.map((fl) => (
              <Card
                key={fl.id}
                padding="none"
                className="overflow-hidden flex flex-col justify-between aurora-glow-hover"
              >
                <div>
                  {/* Fiverr Gig Cover Banner */}
                  <div className="h-28 aurora-work-glow p-4 text-white flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                      <span className="bg-black/25 px-2 py-0.5 rounded-full">
                        {fl.freelanceProfile.availability.replace('_', ' ')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                        {fl.freelanceProfile.experienceYears}y exp
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm line-clamp-1">
                      {fl.freelanceProfile.headline || 'Aurora Freelance Specialist'}
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full aurora-glow-ring p-[2px] shrink-0">
                        <div
                          className="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-xs"
                          style={{ backgroundColor: fl.avatarColor }}
                        >
                          {fl.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm truncate">{fl.displayName}</h3>
                        <p className="text-[11px] text-[#5C5549] dark:text-[#B7B09E] truncate">
                          @{fl.username}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] line-clamp-2">
                      {fl.freelanceProfile.experienceSummary || fl.bio}
                    </p>

                    <div className="flex flex-wrap gap-1">
                      {fl.freelanceProfile.skills.slice(0, 4).map((s) => (
                        <Badge key={s} tone="neutral">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#B7B09E] dark:border-[#3D362E] bg-[#EBE2CC]/60 dark:bg-[#141210]/40 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#5C5549] dark:text-[#B7B09E] block">
                      Starting at
                    </span>
                    <span className="font-display font-extrabold text-sm">
                      ${fl.freelanceProfile.hourlyRateMin}/hr
                    </span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setSelectedTalent(fl)}>
                    View Gig
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* VIEW 3: BUYER / CLIENT LISTINGS */}
      {perspective === 'client' && (
        <div className="space-y-4">
          {myClientListings.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-6 h-6" />}
              title="No buyer project briefs yet"
              description="Post a project requirement to discover freelancers and review proposals—using your same Aurora account."
              action={
                <Button variant="secondary" onClick={() => setCreateOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Create First Brief
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myClientListings.map((proj) => (
                <Card key={proj.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge tone="indigo">{proj.category}</Badge>
                      <h3 className="font-display font-bold text-base mt-1.5">{proj.title}</h3>
                    </div>
                    <Badge tone={proj.status === 'open' ? 'emerald' : 'neutral'}>
                      {proj.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#5C5549] dark:text-[#B7B09E] line-clamp-2">
                    {proj.description}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#B7B09E] dark:border-[#3D362E]">
                    <span className="text-xs font-semibold text-[#5C5549]">
                      {proj.applicationsCount} proposal(s)
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => void handleOpenReviewApps(proj)}>
                      Review Proposals
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* APPLY MODAL */}
      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={`Submit Proposal · ${selectedProject?.title || ''}`}
        subtitle={`Budget: $${selectedProject?.budgetMin}–$${selectedProject?.budgetMax}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5C5549]">Write a clear, tailored proposal</span>
            <Button type="button" size="sm" variant="primary" onClick={() => void handleAiProposalDraft()}>
              <Sparkles className="w-3.5 h-3.5" />
              Draft with Aurora AI
            </Button>
          </div>

          <FormField label="Cover Letter / Approach">
            <textarea
              rows={5}
              required
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Explain relevant experience, deliverables, and timeline..."
              className={INPUT_CLASSES}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Proposed Rate ($)">
              <input
                type="number"
                min={10}
                required
                value={proposedRate}
                onChange={(e) => setProposedRate(e.target.value)}
                className={INPUT_CLASSES}
              />
            </FormField>
            <FormField label="Estimated Duration">
              <input
                type="text"
                required
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                className={INPUT_CLASSES}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSelectedProject(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" isLoading={submittingApp}>
              Submit Proposal
            </Button>
          </div>
        </form>
      </Modal>

      {/* CLIENT CREATE PROJECT MODAL */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Post a Buyer Project Brief"
        subtitle="Freelancers across Aurora Work can discover and apply"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <FormField label="Project Title">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Responsive Portfolio Redesign"
              className={INPUT_CLASSES}
            />
          </FormField>

          <FormField label="Requirements & Scope">
            <textarea
              rows={4}
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Describe deliverables, context, and success criteria..."
              className={INPUT_CLASSES}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as ProjectCategory)}
                className={INPUT_CLASSES}
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Budget Type">
              <select
                value={newBudgetType}
                onChange={(e) => setNewBudgetType(e.target.value as 'fixed' | 'hourly')}
                className={INPUT_CLASSES}
              >
                <option value="fixed">Fixed Price</option>
                <option value="hourly">Hourly Rate</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField label="Min ($)">
              <input
                type="number"
                min={10}
                value={newBudgetMin}
                onChange={(e) => setNewBudgetMin(e.target.value)}
                className={INPUT_CLASSES}
              />
            </FormField>
            <FormField label="Max ($)">
              <input
                type="number"
                min={10}
                value={newBudgetMax}
                onChange={(e) => setNewBudgetMax(e.target.value)}
                className={INPUT_CLASSES}
              />
            </FormField>
            <FormField label="Timeline">
              <input
                type="text"
                value={newTimeline}
                onChange={(e) => setNewTimeline(e.target.value)}
                className={INPUT_CLASSES}
              />
            </FormField>
          </div>

          <FormField label="Required Skills (comma separated)">
            <input
              type="text"
              value={newSkills}
              onChange={(e) => setNewSkills(e.target.value)}
              className={INPUT_CLASSES}
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              Publish Project Brief
            </Button>
          </div>
        </form>
      </Modal>

      {/* CLIENT REVIEW APPLICATIONS MODAL */}
      <Modal
        isOpen={Boolean(reviewProject)}
        onClose={() => setReviewProject(null)}
        title={`Proposals · ${reviewProject?.title || ''}`}
        maxWidthClass="max-w-2xl"
      >
        {projectApps.length === 0 ? (
          <p className="text-sm text-[#5C5549] py-6 text-center">No proposals received yet.</p>
        ) : (
          <div className="space-y-3">
            {projectApps.map((app) => (
              <Card key={app.id} padding="sm" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">
                      {app.freelancerName} (@{app.freelancerUsername})
                    </div>
                    <div className="text-xs text-[#5C5549]">
                      {app.freelancerHeadline} · Proposed ${app.proposedRate} ({app.estimatedDuration})
                    </div>
                  </div>
                  <Badge tone="indigo">{app.status}</Badge>
                </div>
                <p className="text-xs whitespace-pre-wrap">{app.coverLetter}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleUpdateAppStatus(app.id, 'shortlisted')}
                  >
                    Shortlist
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleUpdateAppStatus(app.id, 'accepted')}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleUpdateAppStatus(app.id, 'declined')}
                  >
                    Decline
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => void handleOpenMessages(app)}>
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Modal>

      {/* APPLICATION MESSAGES MODAL */}
      <Modal
        isOpen={Boolean(threadApp)}
        onClose={() => setThreadApp(null)}
        title={`Messages · ${threadApp?.projectTitle || ''}`}
      >
        <div className="space-y-4">
          <div className="max-h-72 overflow-y-auto space-y-2.5">
            {messages.length === 0 ? (
              <p className="text-xs text-[#5C5549] text-center py-6">
                No messages yet. Say hello to align on project milestones.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-xs ${
                    m.senderId === user?.id
                      ? 'aurora-glow-btn text-white ml-8'
                      : 'bg-[#EBE2CC] dark:bg-[#141210] border border-[#B7B09E] dark:border-[#3D362E] mr-8'
                  }`}
                >
                  <div className="font-bold mb-0.5">{m.senderName}</div>
                  <div>{m.body}</div>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Write a message..."
              className={INPUT_CLASSES}
            />
            <Button type="submit">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </Modal>

      {/* TALENT PROFILE MODAL */}
      <Modal
        isOpen={Boolean(selectedTalent)}
        onClose={() => setSelectedTalent(null)}
        title={selectedTalent?.displayName || 'Freelancer Profile'}
        subtitle={selectedTalent?.freelanceProfile.headline}
      >
        {selectedTalent && (
          <div className="space-y-4">
            <p className="text-sm text-[#5C5549] dark:text-[#B7B09E]">
              {selectedTalent.freelanceProfile.experienceSummary || selectedTalent.bio}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {selectedTalent.freelanceProfile.skills.map((s) => (
                <Badge key={s} tone="indigo">
                  {s}
                </Badge>
              ))}
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#5C5549]">
                Portfolio Showcase
              </h4>
              {selectedTalent.freelanceProfile.portfolio.length === 0 ? (
                <p className="text-xs text-[#5C5549]">No portfolio items added yet.</p>
              ) : (
                selectedTalent.freelanceProfile.portfolio.map((item) => (
                  <Card key={item.id} padding="sm">
                    <div className="font-bold text-sm">{item.title}</div>
                    <Badge tone="emerald" className="my-1">
                      {item.category}
                    </Badge>
                    <p className="text-xs text-[#5C5549] dark:text-[#B7B09E]">{item.summary}</p>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
