import { describe, it, vi, expect, afterEach } from 'vitest';
import { config } from '../src/config.js';
import { LlmRunBudget, LlmBudgetStop } from '../src/services/llm/budget.js';
import { LlmClient } from '../src/services/llm/client.js';
import { LlmTaskMetrics } from '../src/services/llm/metrics.js';
import { resolveModel, resolveProvider } from '../src/services/llm/models.js';
import { runLlmWorkQueue } from '../src/services/llm/work-queue.js';
import { completion } from './llm-completion.js';

const options = {
  apiKey: 'test',
  baseUrl: 'https://example.test/',
  model: 'primary',
  fallbackModel: 'fallback',
  timeoutMs: 10000,
};
const request = {
  sessionId: 'test',
  system: 'test',
  prompt: 'test',
  maxOutputTokens: 100,
  parse: (value: unknown) => value,
};

it('resolves model overrides without changing fallback and timeout rules', () => {
  const settings = {
    ...config,
    llmModel: 'default',
    llmFallbackModel: 'fallback',
    summaryModel: 'summary',
    meetingDigestModel: 'preview',
    locationJudgmentModel: undefined,
  };
  expect(resolveModel('paper-summary', settings)).toMatchObject({
    model: 'summary',
    fallbackModel: 'fallback',
  });
  expect(resolveModel('meeting-digest', settings)).toEqual({
    model: 'preview',
    fallbackModel: undefined,
    timeoutMs: config.digestRequestTimeoutMs,
  });
  expect(resolveModel('location-judgment', settings).model).toBe('default');
  expect(
    resolveModel('paper-summary', { ...settings, summaryModel: 'fallback' }).fallbackModel,
  ).toBeUndefined();
  expect(() => resolveProvider('unsupported')).toThrow('LLM_PROVIDER');
});

describe('model request budget', () => {
  afterEach(() => vi.useRealTimers());

  it.each([1, 3])('stops after %i empty answers, including before fallback', async (limit) => {
    const deadline = new Date(Date.now() + 60000);
    const fetch = vi.fn(async () => {
      if (fetch.mock.calls.length === limit) deadline.setTime(0);
      return completion('');
    });
    const metrics = new LlmTaskMetrics();
    const client = new LlmClient({
      ...options,
      fetch,
      metrics,
      budget: new LlmRunBudget({ deadline }),
    });
    await expect(client.generateJson(request)).rejects.toBeInstanceOf(LlmBudgetStop);
    expect(fetch).toHaveBeenCalledTimes(limit);
    expect(metrics).toMatchObject({ requests: limit, retries: limit - 1, fallbacks: 0 });
  });

  it('guards automatic SDK retries after a transient HTTP error', async () => {
    vi.useFakeTimers();
    const deadline = new Date(Date.now() + 500);
    const fetch = vi.fn(async () => new Response('Unavailable', { status: 503 }));
    const client = new LlmClient({ ...options, fetch, budget: new LlmRunBudget({ deadline }) });
    const assertion = expect(client.generateJson(request)).rejects.toBeInstanceOf(LlmBudgetStop);
    await vi.advanceTimersByTimeAsync(5000);
    await assertion;
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('defers interrupted multi-request work and remaining items without reporting an outage', async () => {
    const deadline = new Date(Date.now() + 60000);
    const fetch = vi.fn(async () => {
      deadline.setTime(0);
      return completion('{}');
    });
    const metrics = new LlmTaskMetrics();
    const budget = new LlmRunBudget({ deadline });
    const client = new LlmClient({ ...options, fetch, metrics, budget });
    await runLlmWorkQueue(
      ['1', '2'].map((id) => ({
        id,
        tier: 'immediate',
        time: 0,
        state: 'missing',
        task: 'paper-summary',
        referenced: false,
        metrics,
        run: async () => {
          await client.generateJson(request);
          await client.generateJson(request);
        },
      })),
      { budget, concurrency: 1 },
    );
    expect(fetch).toHaveBeenCalledOnce();
    expect(metrics).toMatchObject({
      deferred: 2,
      failed: 0,
      requests: 1,
      inputTokens: 100,
      outputTokens: 20,
    });
  });

  it('blocks all transport calls on unknown quota', async () => {
    const fetch = vi.fn(async () => completion('{}'));
    const budget = new LlmRunBudget({ readUsage: async () => undefined });
    await expect(
      new LlmClient({ ...options, fetch, budget, tier: 'backlog' }).generateJson(request),
    ).rejects.toMatchObject({ decision: 'unknown' });
    await expect(
      new LlmClient({ ...options, fetch, budget, tier: 'immediate' }).generateJson(request),
    ).rejects.toMatchObject({ decision: 'unknown' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

it('counts actual fallback attempts against the same hard limit as other clients', async () => {
  const budget = new LlmRunBudget({ maximumRequests: 4 });
  const metrics = new LlmTaskMetrics();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion('{}'));
  const client = new LlmClient({ ...options, fetch, metrics, budget });
  expect((await client.generateJson(request)).model).toBe('fallback');
  const second = new LlmClient({ ...options, fetch, budget, tier: 'horizon' });
  await expect(second.generateJson(request)).rejects.toMatchObject({ decision: 'request-limit' });
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(metrics).toMatchObject({ requests: 4, retries: 3, fallbacks: 1 });
});
