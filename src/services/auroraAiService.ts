/**
 * @file src/services/auroraAiService.ts
 * @description Modular frontend service layer for Aurora AI.
 *
 * 1. What this file does:
 *    Dispatches assistant requests to the backend `/api/ai/assist` endpoint so API keys remain server-side.
 * 2. Why this file exists:
 *    Keeps AI invocation clean and decouples UI components from AI transport or prompt formatting.
 * 3. Dependencies: `src/services/apiClient.ts`, `src/types/index.ts`.
 * 4. Used by: `AuroraAIDrawer.tsx`, `CreatorStudioPage.tsx`, `WorkPage.tsx`.
 */

import { apiRequest } from './apiClient';
import type { AuroraAIRequest, AuroraAIResponse } from '../types';

export async function askAuroraAI(request: AuroraAIRequest): Promise<AuroraAIResponse> {
  return apiRequest<AuroraAIResponse>('/api/ai/assist', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
