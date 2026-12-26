import { Tier } from './priority.js';
import { generateText, NoObjectGeneratedError, NoOutputGeneratedError, Output } from 'ai';
import { LlmBudgetStop, LlmRunBudget } from './budget.js';
import { LlmTaskMetrics } from './metrics.js';
import { LlmTask, resolveModel, resolveProvider } from './models.js';
import { config } from '../../config.js';

interface ClientOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  fallbackModel?: string;
  timeoutMs: number;
  fetch?: typeof globalThis.fetch;
  budget?: LlmRunBudget;
  tier?: Tier;
  metrics?: LlmTaskMetrics;
}

export function createTaskClient(
  task: LlmTask,
  apiKey: string,
  options: { budget?: LlmRunBudget; metrics?: LlmTaskMetrics },
  tier: Tier,
) {
  return new LlmClient({
    ...resolveModel(task),
    apiKey,
    baseUrl: config.llmBaseUrl,
    budget: options.budget,
    metrics: options.metrics,
    tier,
  });
}

interface JsonGenerationRequest<T> {
  sessionId: string;
  system: string;
  prompt: string;
  maxOutputTokens: number;
  parse: (value: unknown, finishReason?: string) => T;
  isRetryableResponse?: (error: unknown) => boolean;
}

// Retrying empty answers recovered 42 of 56 papers in the initial comparison.
// Schema errors stay terminal unless the task explicitly recognizes a transient response.
const PRIMARY_ATTEMPTS = 3;

export class LlmClient {
  private readonly provider = resolveProvider();
  readonly providerName = this.provider.name;
  readonly model: string;

  constructor(private readonly options: ClientOptions) {
    this.model = options.model;
  }

  async generateJson<T>(request: JsonGenerationRequest<T>) {
    const { fallbackModel } = this.options;
    const retryable = request.isRetryableResponse ?? isEmptyResponse;
    const fallback = fallbackModel && fallbackModel !== this.model ? fallbackModel : undefined;
    const attempts = PRIMARY_ATTEMPTS + (fallback ? 1 : 0);
    for (let attempt = 1; ; attempt++) {
      const model = attempt > PRIMARY_ATTEMPTS && fallback ? fallback : this.model;
      try {
        const { value, finishReason } = await this.requestObject(request, model, attempt > 1);
        return { value: request.parse(value, finishReason), model, provider: this.providerName };
      } catch (error) {
        if (attempt >= attempts || error instanceof LlmBudgetStop || !retryable(error)) throw error;
      }
    }
  }

  private async requestObject(
    request: JsonGenerationRequest<unknown>,
    model: string,
    retry: boolean,
  ) {
    const { metrics, budget, tier = 'immediate', fetch = globalThis.fetch } = this.options;
    // The SDK retries transient HTTP failures internally. Guard the actual
    // transport so those attempts share the same deadline and accounting.
    const controller = new AbortController();
    const languageModel = this.provider.createModel({
      apiKey: this.options.apiKey,
      baseUrl: this.options.baseUrl,
      model,
      fetch: async (input, init) => {
        if (budget) {
          const decision = await budget.reserve(tier);
          if (decision !== 'go') {
            const stop = new LlmBudgetStop(decision);
            controller.abort(stop);
            throw stop;
          }
        }
        init?.signal?.throwIfAborted();
        if (metrics) {
          metrics.requests++;
          if (retry) metrics.retries++;
          retry = true;
          if (model !== this.model) metrics.fallbacks++;
        }
        return fetch(input, init);
      },
    });

    try {
      const result = await generateText({
        model: languageModel,
        system: request.system,
        prompt: request.prompt,
        temperature: 0,
        maxOutputTokens: request.maxOutputTokens,
        maxRetries: 3,
        timeout: this.options.timeoutMs,
        abortSignal: controller.signal,
        headers: this.provider.headers(request.sessionId),
        output: Output.json(),
      });
      if (metrics) {
        metrics.inputTokens += result.usage.inputTokens ?? 0;
        metrics.outputTokens += result.usage.outputTokens ?? 0;
      }

      return { value: result.output, finishReason: result.finishReason };
    } catch (error) {
      controller.signal.throwIfAborted();
      const value = salvageJsonObject(error);
      if (value === undefined) throw error;
      return {
        value,
        finishReason: NoObjectGeneratedError.isInstance(error) ? error.finishReason : undefined,
      };
    }
  }
}

/**
 * Whether the provider returned nothing this client can use: an empty response,
 * or a response whose text held no balanced JSON object for `salvageJsonObject`.
 */
export function isEmptyResponse(error: unknown): boolean {
  return NoOutputGeneratedError.isInstance(error) || NoObjectGeneratedError.isInstance(error);
}

/**
 * Recover the JSON object from a response the SDK could not parse. Returns
 * `undefined` when the text holds no balanced object — a response truncated by
 * `MAX_OUTPUT_TOKENS` is a real failure and must stay one.
 */
export function salvageJsonObject(error: unknown): unknown {
  if (!NoObjectGeneratedError.isInstance(error) || !error.text) return undefined;
  const text = error.text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```[a-z]*|```/g, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}
