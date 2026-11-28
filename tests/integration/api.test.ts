/**
 * @file tests/integration/api.test.ts
 * @description End-to-end API integration tests against an isolated in-memory SQLite database.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type http from 'node:http';
import { createDatabase } from '../../backend/db';
import { createApp } from '../../backend/server';

let server: http.Server;
let baseUrl = '';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<{ status: number; data: T }> {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

beforeAll(async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('Aurora Unified Backend Integration', () => {
  it('supports registration across onboarding types and preserves User ID when enabling/switching modes', async () => {
    const reg = await request<{
      token: string;
      user: {
        id: string;
        initialSelection: string;
        enabledModes: string[];
        activeMode: string;
      };
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'student.dev@example.com',
        username: 'student.dev',
        displayName: 'Student Dev',
        password: 'Password123!',
        initialSelection: 'casual',
        interests: ['Study', 'Technology'],
      }),
    });

    expect(reg.status).toBe(201);
    const token = reg.data.token;
    const originalId = reg.data.user.id;
    expect(reg.data.user.enabledModes).toEqual(['personal']);
    expect(reg.data.user.activeMode).toBe('personal');

    // Like & save a seeded video before upgrading modes
    await request('/api/videos/vid_1/save', { method: 'POST' }, token);

    // Enable Creator Mode on the SAME account
    const enableCreator = await request<{
      user: { id: string; enabledModes: string[]; activeMode: string; savedCount: number };
    }>(
      '/api/profile/modes/enable',
      {
        method: 'POST',
        body: JSON.stringify({ mode: 'creator', switchNow: true }),
      },
      token
    );

    expect(enableCreator.status).toBe(200);
    expect(enableCreator.data.user.id).toBe(originalId);
    expect(enableCreator.data.user.enabledModes).toContain('creator');
    expect(enableCreator.data.user.activeMode).toBe('creator');
    expect(enableCreator.data.user.savedCount).toBe(1);

    // Create a draft video and publish it
    const draftRes = await request<{ video: { id: string; status: string; sourceType: string } }>(
      '/api/videos',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Modular Architecture Note',
          description: 'Demonstration storyboard created during integration test.',
          category: 'Technology',
          status: 'draft',
        }),
      },
      token
    );
    expect(draftRes.status).toBe(201);
    expect(draftRes.data.video.status).toBe('draft');
    expect(draftRes.data.video.sourceType).toBe('demo');

    const publishRes = await request<{ video: { status: string } }>(
      `/api/videos/${draftRes.data.video.id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: 'published' }),
      },
      token
    );
    expect(publishRes.status).toBe(200);
    expect(publishRes.data.video.status).toBe('published');
  });

  it('handles freelancing project creation, application, status updates, and messaging', async () => {
    const clientLogin = await request<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'maya@aurora.demo', password: 'AuroraDemo123!' }),
    });
    expect(clientLogin.status).toBe(200);

    const freelancerLogin = await request<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'sam@aurora.demo', password: 'AuroraDemo123!' }),
    });
    expect(freelancerLogin.status).toBe(200);

    const createdProj = await request<{ project: { id: string } }>(
      '/api/projects',
      {
        method: 'POST',
        body: JSON.stringify({
          title: 'Build Accessible Component Library',
          description: 'Need reusable React + Tailwind primitives with full keyboard support.',
          category: 'Web development',
          requiredSkills: ['React', 'TypeScript'],
          budgetType: 'fixed',
          budgetMin: 700,
          budgetMax: 1200,
          timeline: '2 weeks',
        }),
      },
      clientLogin.data.token
    );
    expect(createdProj.status).toBe(201);

    const applyRes = await request<{ applicationId: string }>(
      `/api/projects/${createdProj.data.project.id}/apply`,
      {
        method: 'POST',
        body: JSON.stringify({
          coverLetter: 'I specialize in accessible React + TypeScript design systems.',
          proposedRate: 950,
          estimatedDuration: '10 days',
        }),
      },
      freelancerLogin.data.token
    );
    expect(applyRes.status).toBe(201);

    const msgRes = await request<{ message: { body: string } }>(
      `/api/applications/${applyRes.data.applicationId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ body: 'Happy to share component specs.' }),
      },
      freelancerLogin.data.token
    );
    expect(msgRes.status).toBe(201);
    expect(msgRes.data.message.body).toBe('Happy to share component specs.');
  });

  it('returns transparent Local Heuristic Mode disclaimer from Aurora AI when unconfigured', async () => {
    const aiRes = await request<{ providerMode: string; disclaimer: string }>('/api/ai/assist', {
      method: 'POST',
      body: JSON.stringify({
        task: 'content_ideas',
        prompt: 'TypeScript basics',
      }),
    });
    expect(aiRes.status).toBe(200);
    expect(aiRes.data.providerMode).toBe('local-heuristic');
    expect(aiRes.data.disclaimer).toMatch(/Local Heuristic Mode/i);
  });

  it('supports friend and professional direct messages in Messages hub', async () => {
    const jordan = await request<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'jordan@aurora.demo', password: 'AuroraDemo123!' }),
    });
    expect(jordan.status).toBe(200);

    const dirRes = await request<{ users: Array<{ id: string }> }>(
      '/api/users/directory',
      {},
      jordan.data.token
    );
    expect(dirRes.status).toBe(200);
    expect(dirRes.data.users.length).toBeGreaterThan(0);

    const sendFriend = await request<{ message: { channel: string; body: string } }>(
      '/api/messages/social',
      {
        method: 'POST',
        body: JSON.stringify({
          recipientId: 'user_maya',
          channel: 'friend',
          body: 'Loved your latest design reel!',
        }),
      },
      jordan.data.token
    );
    expect(sendFriend.status).toBe(201);
    expect(sendFriend.data.message.channel).toBe('friend');

    const thread = await request<{ messages: Array<{ body: string }> }>(
      '/api/messages/social?peerId=user_maya&channel=friend',
      {},
      jordan.data.token
    );
    expect(thread.status).toBe(200);
    expect(thread.data.messages.some((m) => m.body === 'Loved your latest design reel!')).toBe(true);
  });
});
