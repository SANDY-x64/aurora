/**
 * @file backend/aiService.ts
 * @description Server-side Aurora AI service with transparent local-heuristic fallback and API-ready adapter.
 *
 * 1. What this file does:
 *    Handles AI assistant requests from the frontend without ever exposing API keys to client code.
 * 2. Why this file exists:
 *    Separates prompt routing and AI provider integration into one backend module.
 *    When no external AI key is configured, provides honest, clearly labeled local heuristic guidance.
 * 3. Main function:
 *    - `generateAuroraAIResponse(req)`: Routes task types (ideas, captions, schedule, proposals, analytics, etc.).
 * 4. Dependencies: `src/types/index.ts`.
 * 5. Used by: `backend/server.ts` (`POST /api/ai/assist`).
 * 6. How to extend: Add an `external-api` provider branch reading `process.env.AURORA_AI_API_KEY`.
 */

import type { AuroraAIRequest, AuroraAIResponse } from '../src/types';

const LOCAL_DISCLAIMER =
  'Local Heuristic Mode: No external AI API key is configured on the server. Responses are structured planning templates rather than live LLM output.';

export async function generateAuroraAIResponse(
  request: AuroraAIRequest
): Promise<AuroraAIResponse> {
  const apiKey = process.env.AURORA_AI_API_KEY?.trim();
  const provider = process.env.AURORA_AI_PROVIDER?.trim() || 'local';

  // Future external LLM adapter hook (server-side only; keys never touch browser code).
  if (apiKey && provider !== 'local') {
    try {
      const model = process.env.AURORA_AI_MODEL?.trim() || 'gpt-4o-mini';
      const systemPrompt =
        'You are Aurora AI, a helpful assistant for short-form video creators, learners, and freelancers. Keep advice practical, honest, and concise.';

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Task: ${request.task}\nContext: ${JSON.stringify(request.context || {})}\nPrompt: ${request.prompt}`,
            },
          ],
          temperature: 0.6,
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          return {
            reply: content,
            providerMode: 'external-api',
            modelLabel: model,
            disclaimer: 'Generated via configured server-side AI provider.',
            suggestions: buildQuickFollowUps(request.task),
          };
        }
      }
    } catch {
      // Fall back cleanly to local heuristic mode if external provider fails.
    }
  }

  return buildLocalHeuristicResponse(request);
}

function buildQuickFollowUps(task: AuroraAIRequest['task']): string[] {
  switch (task) {
    case 'content_ideas':
      return ['Draft captions for idea #1', 'Build a 3-day posting schedule', 'Recommend study topics'];
    case 'draft_proposal':
      return ['Suggest matching freelance projects', 'Refine my portfolio summary'];
    case 'summarize_analytics':
      return ['Generate content ideas', 'Create a weekly schedule'];
    default:
      return ['Generate content ideas', 'Suggest freelance opportunities', 'Recommend learning videos'];
  }
}

function buildLocalHeuristicResponse(request: AuroraAIRequest): AuroraAIResponse {
  const topic = request.prompt.trim() || 'your current focus';
  const interests = request.context?.interests?.length
    ? request.context.interests.join(', ')
    : 'Technology, Study, Creativity';
  const skills = request.context?.skills?.length
    ? request.context.skills.join(', ')
    : 'UI/UX Design, Web Development, Video Editing';

  let reply = '';

  switch (request.task) {
    case 'content_ideas':
      reply = [
        `Here are 3 structured short-video concepts tailored around "${topic}":`,
        `1. 45-sec Problem → Fix Breakdown: Show a real bottleneck in ${topic}, demonstrate one concrete fix, and end with a 1-sentence takeaway.`,
        `2. "Before & After" Walkthrough: Compare a rough draft vs. a polished outcome in 3 visual steps.`,
        `3. Myth vs. Reality Quick Check: Address one common misconception in ${interests} with an actionable checklist.`,
      ].join('\n\n');
      break;

    case 'suggest_captions':
      reply = [
        `Suggested caption options for "${topic}":`,
        `• Educational: "One workflow shift that saved hours on ${topic} — here is the exact breakdown. #AuroraStudy #Workflow"`,
        `• Builder Log: "Documenting step 2 of ${topic}. Honest progress over perfection. #CreatorLog #BuildInPublic"`,
        `• Concise Hook: "Stop overcomplicating ${topic}. Try this 30-second framework instead."`,
      ].join('\n\n');
      break;

    case 'content_schedule':
      reply = [
        `Balanced 1-Week Creator Schedule (Low-Burnout Cadence):`,
        `• Monday (Deep Value): Publish 1 tutorial or walkthrough on ${topic}.`,
        `• Wednesday (Behind the Scenes): Share a 30-second draft breakdown or tooling tip.`,
        `• Friday (Community Prompt): Ask a focused question in your niche (${interests}) and reply to comments.`,
      ].join('\n\n');
      break;

    case 'summarize_analytics': {
      const a = request.context?.analytics;
      if (!a) {
        reply = 'Enable Creator Mode and publish at least one video to review engagement summaries here.';
      } else {
        reply = [
          `Creator Performance Snapshot:`,
          `• Output: ${a.publishedCount} published video(s) and ${a.draftCount} draft(s).`,
          `• Reach & Resonance: ${a.totalViews} views, ${a.totalLikes} likes, ${a.totalSaves} saves, and ${a.totalComments} comments (${a.engagementRatePercent}% engagement rate).`,
          `• Next Action: ${
            a.draftCount > 0
              ? 'Finish and publish one of your pending drafts while momentum is active.'
              : 'Double down on your top-performing category (' + a.topCategory + ') with a follow-up part 2.'
          }`,
        ].join('\n\n');
      }
      break;
    }

    case 'suggest_freelance':
      reply = [
        `Freelance Positioning Tips for your skills (${skills}):`,
        `• Filter Aurora Work by projects requesting ${skills.split(',')[0].trim()} and highlight measurable deliverables in your first two sentences.`,
        `• Keep 2–3 focused portfolio items attached to your profile with clear scope and outcomes.`,
        `• Ask clarifying scope questions early in the application message thread before quoting final milestones.`,
      ].join('\n\n');
      break;

    case 'draft_proposal':
      reply = [
        `Proposal Draft${request.context?.projectTitle ? ` for "${request.context.projectTitle}"` : ''}:`,
        `Hi! I reviewed your requirements for ${request.context?.projectTitle || topic}. With hands-on experience in ${skills}, I can deliver a clean, well-documented implementation.`,
        `Proposed Approach:\n1. Align on scope, edge cases, and deliverables on day 1.\n2. Share an early working milestone for feedback.\n3. Deliver tested final assets with handover notes.`,
        `Let me know if you'd like to review relevant portfolio samples before kicking off.`,
      ].join('\n\n');
      break;

    case 'recommend_learning':
      reply = [
        `Recommended Intentional Learning Session:`,
        `• Select a 15-minute session in Aurora Discover with categories: ${interests}.`,
        `• Focus on 1 actionable concept, save the top 2 videos for reference, and pause when the session timer completes.`,
      ].join('\n\n');
      break;

    default:
      reply = [
        `Aurora AI Assistant is ready to help with "${topic}".`,
        `Depending on your active mode (${request.context?.activeMode || 'personal'}), you can ask me to:`,
        `• Recommend a focused 5/15/30-min learning session (${interests})`,
        `• Brainstorm short-video ideas, captions, or weekly creator schedules`,
        `• Draft tailored freelance proposals using your listed skills (${skills})`,
      ].join('\n\n');
      break;
  }

  return {
    reply,
    providerMode: 'local-heuristic',
    modelLabel: 'Aurora Local Planner v1',
    disclaimer: LOCAL_DISCLAIMER,
    suggestions: buildQuickFollowUps(request.task),
  };
}
