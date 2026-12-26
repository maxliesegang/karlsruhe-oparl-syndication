import type { LanguageModel } from 'ai';
import type { LlmUsage } from './quota-policy.js';
import { config } from '../../config.js';
import { openCode } from './providers/opencode.js';

export type LlmTask = 'paper-summary' | 'meeting-digest' | 'location-judgment';

interface Credentials {
  apiKey: string;
  baseUrl: string;
}
export interface LlmProvider {
  name: string;
  headers(sessionId: string): Record<string, string>;
  createModel(
    options: Credentials & { model: string; fetch: typeof globalThis.fetch },
  ): LanguageModel;
  listModels(options: Credentials): Promise<string[]>;
  readUsage?(options: Credentials): Promise<LlmUsage | undefined>;
}

export function resolveProvider(name = config.llmProvider): LlmProvider {
  if (name === 'opencode') return openCode;
  throw new Error(`Unsupported LLM_PROVIDER: ${name}`);
}

export function resolveModel(task: LlmTask, settings = config) {
  const overrides = {
    'paper-summary': settings.summaryModel,
    'meeting-digest': settings.meetingDigestModel,
    'location-judgment': settings.locationJudgmentModel,
  };
  const model = overrides[task]?.trim() || settings.llmModel;
  const fallbackModel =
    task === 'meeting-digest' || settings.llmFallbackModel === model
      ? undefined
      : settings.llmFallbackModel || undefined;
  const timeoutMs =
    task === 'meeting-digest' ? settings.digestRequestTimeoutMs : settings.summaryRequestTimeoutMs;
  return { model, fallbackModel, timeoutMs };
}
