import type { LlmProvider } from '../models.js';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { fetchOpenCodeUsage } from './opencode-usage.js';

const SESSION_HEADER = 'x-opencode-session';
const name = 'opencode-go';

export const openCode: LlmProvider = {
  name,
  headers: (sessionId: string) => ({ [SESSION_HEADER]: sessionId }),
  readUsage: fetchOpenCodeUsage,
  createModel({ apiKey, baseUrl, model, fetch }) {
    return createOpenAICompatible({ name, apiKey, baseURL: baseUrl.replace(/\/$/, ''), fetch })(
      model,
    );
  },
  async listModels({ apiKey, baseUrl }) {
    const response = await fetch(new URL('models', baseUrl), {
      headers: { Authorization: `Bearer ${apiKey}`, [SESSION_HEADER]: 'karlsruhe-oparl-models' },
    });
    if (!response.ok)
      throw new Error(`Could not list models: HTTP ${response.status} ${await response.text()}`);
    const payload = (await response.json()) as { data?: Array<{ id?: string }> };
    const ids = (payload.data ?? []).map((model) => model.id).filter((id): id is string => !!id);
    if (!ids.length) throw new Error('The endpoint returned no models.');
    return ids;
  },
};
