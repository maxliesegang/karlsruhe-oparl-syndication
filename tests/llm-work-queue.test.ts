import { afterEach, describe, expect, it, vi } from 'vitest';
import { LlmRunBudget, LlmUsage } from '../src/llm-budget.js';
import {
  classifyLlmWork,
  compareLlmWorkPriority,
  createLlmStepWork,
  runLlmWorkQueue,
} from '../src/llm-work-queue.js';

const reservedUsage: LlmUsage = {
  windows: [{ name: 'rolling', percent: 95, status: 'ok' }],
};

function items(...essential: boolean[]) {
  return essential.map((value, id) => ({ id, essential: value }));
}

describe('LLM work queue', () => {
  afterEach(() => vi.useRealTimers());

  it('runs batches of `concurrency` in order, splitting where essential work ends', async () => {
    const events: string[] = [];
    await runLlmWorkQueue(items(true, true, true, false, false), {
      label: 'test item',
      concurrency: 2,
      work: async ({ id }) => {
        events.push(`start ${id}`);
        await Promise.resolve();
        events.push(`end ${id}`);
      },
    });
    // The third essential item runs alone rather than sharing a batch with archive work.
    expect(events).toEqual([
      'start 0',
      'start 1',
      'end 0',
      'end 1',
      'start 2',
      'end 2',
      'start 3',
      'start 4',
      'end 3',
      'end 4',
    ]);
  });

  it('never puts essential and paced work in one batch', async () => {
    const started: number[] = [];
    await runLlmWorkQueue(items(true, false, false), {
      label: 'test item',
      concurrency: 2,
      budget: new LlmRunBudget({ readUsage: async () => reservedUsage, marginPercent: 10 }),
      work: async ({ id }) => {
        started.push(id);
      },
    });
    // Usage leaves no room for non-essential work: the essential item still runs.
    expect(started).toEqual([0]);
  });

  it('stops at the deadline', async () => {
    const work = vi.fn().mockResolvedValue(undefined);
    await runLlmWorkQueue(items(true, true), {
      label: 'test item',
      concurrency: 1,
      budget: new LlmRunBudget({ deadline: new Date(Date.now() - 1) }),
      work,
    });
    expect(work).not.toHaveBeenCalled();
  });

  it('reads account usage at most every two minutes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-04T12:00:00Z'));
    const readUsage = vi.fn().mockResolvedValue({ windows: [] });
    const budget = new LlmRunBudget({ readUsage });

    await budget.check(false);
    await budget.check(false);
    expect(readUsage).toHaveBeenCalledOnce();

    vi.setSystemTime(new Date('2026-11-04T12:02:00Z'));
    await budget.check(false);
    expect(readUsage).toHaveBeenCalledTimes(2);
  });
});

describe('createLlmStepWork', () => {
  it('runs the essential items in the current phase, the rest and the report in the archive phase', async () => {
    const done: number[] = [];
    const report = vi.fn();
    const work = createLlmStepWork(items(true, false, true, false), {
      label: 'test item',
      concurrency: 1,
      work: async ({ id }) => {
        done.push(id);
      },
      report,
    });

    await work.runCurrent();
    expect(done).toEqual([0, 2]);
    expect(report).not.toHaveBeenCalled();

    await work.runArchive();
    expect(done).toEqual([0, 2, 1, 3]);
    expect(report).toHaveBeenCalledOnce();
  });
});

describe('compareLlmWorkPriority', () => {
  const windowStart = Date.parse('2026-01-01T00:00:00Z');
  const item = (id: string, sitting: string, isPublished: boolean, hasStoredOutput: boolean) => ({
    id,
    ...classifyLlmWork({
      latestSittingTime: Date.parse(sitting),
      windowStart,
      isPublished,
      hasStoredOutput,
    }),
  });

  it('orders current before archive, missing before upgrade, hidden before never-had, newest first', () => {
    const ordered = [
      item('archive-upgrade', '2025-12-01', true, true),
      item('current-upgrade', '2026-05-01', true, true),
      item('archive-missing', '2025-11-01', false, false),
      item('current-missing-old', '2026-02-01', false, false),
      item('current-hidden', '2026-01-15', false, true),
      item('current-missing-new', '2026-06-01', false, false),
    ].sort(compareLlmWorkPriority);

    expect(ordered.map(({ id }) => id)).toEqual([
      'current-hidden',
      'current-missing-new',
      'current-missing-old',
      'current-upgrade',
      'archive-missing',
      'archive-upgrade',
    ]);
  });
});
