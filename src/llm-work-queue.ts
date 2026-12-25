import { LlmBudgetDecision, LlmRunBudget } from './llm-budget.js';
import { logger } from './logger.js';

/** A unit of LLM work. Essential work runs regardless of quota pacing; see `LlmRunBudget`. */
export interface LlmWorkItem {
  essential: boolean;
}

/**
 * Where a cached, content-addressed LLM output (a paper summary, a place judgment)
 * stands in the run's priority order. Every paper step classifies its work with
 * `classifyLlmWork` and sorts it with `compareLlmWorkPriority`, so all of them
 * agree on what "current" means and in which order the archive is filled.
 */
export interface PrioritizedLlmWorkItem extends LlmWorkItem {
  /** Start of the paper's latest sitting; its own date without one. */
  latestSittingTime: number;
  /** An output is published already; this request would only upgrade its prompt version. */
  upgrade: boolean;
  /** A stored output is hidden because its source changed. */
  replacesHidden: boolean;
}

export function classifyLlmWork(options: {
  latestSittingTime: number;
  /** Sittings at or after this instant are current feed content (`SUMMARY_WINDOW_DAYS`). */
  windowStart: number;
  isPublished: boolean;
  hasStoredOutput: boolean;
}): PrioritizedLlmWorkItem {
  return {
    latestSittingTime: options.latestSittingTime,
    essential: options.latestSittingTime >= options.windowStart,
    upgrade: options.isPublished,
    replacesHidden: options.hasStoredOutput && !options.isPublished,
  };
}

/**
 * The whole scheduling policy of a paper step, as one comparator:
 *
 * 1. latest sitting inside the window (current feed content) before the archive;
 * 2. nothing publishable before an upgrade of an output that is still shown;
 * 3. a hidden stale output before a paper that never had one;
 * 4. newest sitting first.
 *
 * So current entries are covered first and spare capacity backfills the archive,
 * newest first — there is no separate backfill mode. Callers add their own tie-break.
 */
export function compareLlmWorkPriority(
  a: PrioritizedLlmWorkItem,
  b: PrioritizedLlmWorkItem,
): number {
  return (
    Number(b.essential) - Number(a.essential) ||
    Number(a.upgrade) - Number(b.upgrade) ||
    Number(b.replacesHidden) - Number(a.replacesHidden) ||
    b.latestSittingTime - a.latestSittingTime
  );
}

/**
 * One LLM step's selected work, split in two so a run can serve the current work
 * of *every* step before the archive work of any: otherwise a slow provider lets
 * the first step's backfill use up the shared deadline while a later step's
 * current papers wait. `runCurrent` must be called before `runArchive`; the
 * step's report is logged once both phases are done.
 */
export interface LlmStepWork {
  runCurrent(): Promise<void>;
  runArchive(): Promise<void>;
}

/** For a step that has nothing to send this run. */
export const NO_LLM_WORK: LlmStepWork = {
  runCurrent: async () => {},
  runArchive: async () => {},
};

export function createLlmStepWork<T extends LlmWorkItem>(
  items: readonly T[],
  options: {
    label: string;
    concurrency: number;
    budget?: LlmRunBudget;
    work: (item: T) => Promise<void>;
    /** Logged after the archive phase: counts, the outage phrase, fallback warnings. */
    report: () => void;
  },
): LlmStepWork {
  const run = (essential: boolean) =>
    runLlmWorkQueue(
      items.filter((item) => item.essential === essential),
      options,
    );
  return {
    runCurrent: () => run(true),
    runArchive: async () => {
      await run(false);
      options.report();
    },
  };
}

/** Runs a whole step: its current work, then its archive work. For single-step callers. */
export async function runLlmStepWork(work: LlmStepWork): Promise<void> {
  await work.runCurrent();
  await work.runArchive();
}

/**
 * Runs `work` over `items` in order, `concurrency` at a time, asking `budget`
 * before each batch and stopping at its first refusal; the items left over are
 * picked up by the next run. Items must be ordered by importance, essential ones
 * first, so a refusal never strands an essential item behind a deferred one. A
 * batch never mixes essential and non-essential items, so pacing applies exactly.
 *
 * Every LLM step goes through here, so the time budget, quota pacing and their log
 * lines behave the same for all of them.
 */
export async function runLlmWorkQueue<T extends LlmWorkItem>(
  items: readonly T[],
  options: {
    /** Singular noun for log lines, e.g. "paper summary". */
    label: string;
    concurrency: number;
    budget?: LlmRunBudget;
    work: (item: T) => Promise<void>;
  },
): Promise<void> {
  const budget = options.budget ?? new LlmRunBudget();
  let offset = 0;
  while (offset < items.length) {
    const first = items[offset];
    const decision = await budget.check(first.essential);
    if (decision !== 'go') {
      logStop(decision, items.length - offset, options.label);
      return;
    }
    const batch = [first];
    for (
      let next = offset + 1;
      next < items.length &&
      batch.length < options.concurrency &&
      items[next].essential === first.essential;
      next++
    ) {
      batch.push(items[next]);
    }
    await Promise.all(batch.map(options.work));
    offset += batch.length;
  }
}

function logStop(decision: Exclude<LlmBudgetDecision, 'go'>, remaining: number, label: string) {
  const items = `${remaining} ${label}(s)`;
  if (decision === 'deadline') {
    logger.info(`LLM time budget used up; ${items} left for the next run.`);
  } else if (decision === 'exhausted') {
    // Not an outage: the quota resets on its own. Deliberately not the
    // "attempt(s) failed this run" phrase the workflow alarms on.
    logger.warn(`LLM quota exhausted; ${items} left for the next run.`);
  } else {
    logger.info(`Paced by account usage; ${items} wait for spare capacity.`);
  }
}
