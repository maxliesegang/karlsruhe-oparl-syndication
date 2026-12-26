import { APICallError, RetryError } from 'ai';
import { config } from '../../config.js';
import { logger } from '../../logger.js';
import { FailureStore, fingerprint } from '../../store/failure-store.js';
import { LlmBudgetStop, LlmRunBudget } from './budget.js';
import { LlmTaskMetrics } from './metrics.js';
import { LlmTask, resolveModel } from './models.js';
import { ResultState, Tier } from './priority.js';

export interface Job {
  id: string;
  tier: Tier;
  time: number;
  nextSitting?: number;
  referenced: boolean;
  task: LlmTask;
  state: ResultState;
  metrics: LlmTaskMetrics;
  run: () => Promise<void>;
}
export interface LlmStepWork {
  jobs: Job[];
  report: () => void;
}
export const NO_LLM_WORK: LlmStepWork = { jobs: [], report: () => {} };

export interface WorkOptions {
  budget?: LlmRunBudget;
  concurrency?: number;
  failures?: FailureStore;
  now?: () => Date;
  regenerate?: boolean;
  throwOnFailure?: boolean;
}

function providerFailure(error: unknown): boolean {
  if (RetryError.isInstance(error)) return providerFailure(error.lastError);
  if (APICallError.isInstance(error))
    return (
      !error.statusCode ||
      error.statusCode >= 500 ||
      [401, 403, 404, 429].includes(error.statusCode)
    );
  return error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name);
}

export function createJob(
  job: Job,
  sourceHash: string,
  prompt: string,
  options: WorkOptions,
): Job | undefined {
  const { failures } = options;
  const key = job.task + ':' + job.id;
  const model = resolveModel(job.task);
  const input = fingerprint(
    sourceHash,
    prompt,
    config.llmProvider,
    model.model,
    model.fallbackModel ?? '',
  );
  if (options.regenerate) failures?.reset(key);
  if (failures?.cooling(key, input, job.tier === 'immediate', options.now?.().getTime())) {
    job.metrics.cooldown++;
    return undefined;
  }
  return {
    ...job,
    run: async () => {
      try {
        await job.run();
        job.metrics.succeeded++;
        failures?.reset(key);
      } catch (error) {
        if (error instanceof LlmBudgetStop) throw error;
        job.metrics.failed++;
        if (!providerFailure(error)) failures?.fail(key, input, options.now?.().getTime());
        if (options.throwOnFailure) throw error;
        logger.warn(`Could not generate ${job.task} for ${job.id}.`, error);
      }
    },
  };
}

/** Each worker owns a complete paper within one tier. Other workers can
 * progress independently. No lower tier starts until this pool drains. */
export async function runLlmWorkQueue(jobs: Job[], options: WorkOptions) {
  if (!jobs.length) return;
  const groups = new Map<string, Job[]>();
  for (const job of jobs) {
    const group = groups.get(job.id);
    if (group) group.push(job);
    else groups.set(job.id, [job]);
  }
  const pending = groups.values();
  const concurrency = options.concurrency ?? config.llmConcurrency;
  const budget = options.budget;
  let stop: LlmBudgetStop | undefined;
  const started = Date.now();
  async function worker() {
    for (const group of pending) {
      for (const job of group) {
        if (stop) {
          job.metrics.deferred++;
          continue;
        }
        try {
          const decision = await budget?.check(job.tier);
          if (decision && decision !== 'go') throw new LlmBudgetStop(decision);
          if (stop) {
            job.metrics.deferred++;
            continue;
          }
          await job.run();
        } catch (error) {
          if (!(error instanceof LlmBudgetStop)) throw error;
          stop = error;
          job.metrics.deferred++;
        }
      }
    }
  }
  const results = await Promise.allSettled(
    Array.from({ length: Math.min(concurrency, groups.size) }, worker),
  );
  const duration = Date.now() - started;
  for (const metrics of new Set(jobs.map((j) => j.metrics))) metrics.durationMs += duration;
  if (stop) logger.info(`LLM ${jobs[0].tier} work deferred (${stop.decision}).`);
  for (const result of results) if (result.status === 'rejected') throw result.reason;
}
