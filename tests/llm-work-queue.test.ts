import { it, expect, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LlmRunBudget, LlmBudgetStop } from '../src/services/llm/budget.js';
import { LlmTaskMetrics } from '../src/services/llm/metrics.js';
import { workTier } from '../src/services/llm/priority.js';
import { createJob, Job, runLlmWorkQueue } from '../src/services/llm/work-queue.js';
import { runWorkPlan } from '../src/services/llm/work-planner.js';
import { FailureStore } from '../src/store/failure-store.js';
import {
  paperRelevance,
  promoteReferences,
  PaperRelevance,
} from '../src/services/llm/relevance.js';
import type { Paper } from '../src/types/index.js';

function job(id: string, overrides: Partial<Job> = {}): Job {
  return {
    id,
    tier: 'immediate',
    state: 'missing',
    time: 0,
    referenced: false,
    metrics: new LlmTaskMetrics(),
    task: 'paper-summary',
    run: vi.fn(),
    ...overrides,
  };
}

it('serves preview dependencies once, then remaining summaries, enrichment and historical papers', async () => {
  const events: string[] = [];
  const jobs = [
    job('old', { tier: 'backlog' }),
    job('new', { tier: 'horizon', time: 100 }),
    job('location', { task: 'location-judgment' }),
    job('reference', { tier: 'horizon', referenced: true, task: 'location-judgment' }),
    job('reference', { tier: 'horizon', referenced: true }),
    job('later', { time: 1000 }),
    job('week'),
    job('day'),
    job('maintenance', { tier: 'maintenance' }),
  ];
  for (const item of jobs)
    item.run = async () => {
      events.push(item.id + (item.task === 'location-judgment' ? ' location' : ''));
    };
  await runWorkPlan(
    jobs,
    { concurrency: 1 },
    {
      day: new Set(['day']),
      week: new Set(['day', 'week']),
      generate: async (lead) => {
        events.push(lead + ' preview');
      },
    },
  );
  expect(events).toEqual([
    'day',
    'day preview',
    'week',
    'week preview',
    'later',
    'location location',
    'reference',
    'reference location',
    'new',
    'old',
    'maintenance',
  ]);
});

it('fills idle workers without overlapping tasks on a paper or crossing tier boundaries', async () => {
  const events: string[] = [];
  let release!: () => void;
  const slow = new Promise<void>((resolve) => {
    release = resolve;
  });
  await runWorkPlan(
    [
      job('a', {
        tier: 'horizon',
        run: async () => {
          await slow;
          events.push('a');
        },
      }),
      job('a', {
        tier: 'horizon',
        task: 'location-judgment',
        run: async () => {
          events.push('a2');
        },
      }),
      job('b', {
        tier: 'horizon',
        run: async () => {
          events.push('b');
        },
      }),
      job('c', {
        tier: 'horizon',
        run: async () => {
          events.push('c');
          release();
        },
      }),
      job('d', {
        tier: 'backlog',
        run: async () => {
          events.push('d');
        },
      }),
    ],
    { concurrency: 2 },
  );
  expect(events).toEqual(['b', 'c', 'a', 'a2', 'd']);
});

it('demotes only optional upgrades by one tier', () => {
  expect(workTier('immediate', 'upgrade')).toBe('horizon');
  expect(workTier('horizon', 'upgrade')).toBe('backlog');
  expect(workTier('backlog', 'upgrade')).toBe('maintenance');
  expect(workTier('backlog', 'invalidated')).toBe('backlog');
  expect(workTier('immediate', 'missing')).toBe('immediate');
});

it('promotes only direct, explicit targets of originally relevant sources', () => {
  const papers = new Map<string, PaperRelevance>(
    ['a', 'b', 'c', 'd', 'e'].map((id) => [
      id,
      { time: 0, tier: id === 'a' ? 'immediate' : 'backlog', referenced: false },
    ]),
  );
  promoteReferences(papers, {
    version: 1,
    papers: {
      a: { b: ['cites'], d: ['cited-by'], e: ['same-title', 'reference-family'] },
      b: { c: ['cites'] },
    },
  });
  expect([...papers.values()].map((v) => v.tier)).toEqual([
    'immediate',
    'horizon',
    'backlog',
    'backlog',
    'backlog',
  ]);
});

it('uses substantive dates and ignores meeting records and migration timestamps', () => {
  const now = new Date('2026-03-01T00:00:00Z');
  const paper = {
    date: '2015-01-01',
    modified: '2026-02-28',
    auxiliaryFile: [
      { name: 'Protokoll', modified: '2026-02-25' },
      { name: 'Antrag', date: '2015-01-01', modified: '2025-03-03T14:30:18+01:00' },
    ],
  } as Paper;
  expect(paperRelevance(paper, 0, now).tier).toBe('backlog');
  expect(paperRelevance(paper, Date.parse('2021-03-01'), now).tier).toBe('horizon');
  expect(paperRelevance(paper, Date.parse('2026-04-01'), now).tier).toBe('immediate');
  paper.auxiliaryFile![1].modified = '2026-02-28';
  expect(paperRelevance(paper, 0, now).tier).toBe('immediate');
});

it('does not execute work past a deadline', async () => {
  const item = job('a');
  await runLlmWorkQueue([item], { budget: new LlmRunBudget({ deadline: new Date(0) }) });
  expect(item.run).not.toHaveBeenCalled();
  expect(item.metrics.deferred).toBe(1);
});

it('persists backoff, caps urgent work at one day, resets changed inputs and success', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'llm-failures-'));
  try {
    const file = path.join(dir, 'state.json');
    const previous = new FailureStore(file);
    for (let i = 0; i < 8; i++) previous.fail('task', 'v1', 0);
    await previous.saveToDisk();
    const current = new FailureStore(file);
    await current.loadFromDisk();
    expect(current.cooling('task', 'v1', false, 29 * 86400000)).toBe(true);
    expect(current.cooling('task', 'v1', false, 30 * 86400000)).toBe(false);
    expect(current.cooling('task', 'v1', true, 86400000)).toBe(false);
    expect(current.cooling('task', 'v2', false, 0)).toBe(false);
    current.fail('task', 'v2', 0);
    expect(current.cooling('task', 'v2', false, 0)).toBe(false);
    current.reset('task');
    await current.saveToDisk();
    await previous.loadFromDisk();
    expect(previous.cooling('task', 'v1', true, 0)).toBe(false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it('isolates cooldowns by task and excludes quota and provider interruptions', async () => {
  const options = { failures: new FailureStore() };
  const failing = job('a', {
    run: async () => {
      throw new Error('schema');
    },
  });
  for (let i = 0; i < 2; i++) await createJob(failing, 'source', 'v1', options)!.run();
  expect(createJob(failing, 'source', 'v1', options)).toBeUndefined();
  expect(createJob(job('a', { task: 'location-judgment' }), 'source', 'v1', options)).toBeDefined();
  expect(createJob(failing, 'source', 'v2', options)).toBeDefined();
  for (const error of [
    new LlmBudgetStop('request-limit'),
    new DOMException('timeout', 'TimeoutError'),
  ]) {
    const item = job('b', {
      run: async () => {
        throw error;
      },
    });
    for (let i = 0; i < 3; i++)
      await runLlmWorkQueue([createJob(item, 's', 'v', options)!], options);
    expect(item.metrics.cooldown).toBe(0);
  }
});

it('orders upcoming immediate work by the nearest sitting before recently updated papers', async () => {
  const order: string[] = [];
  const jobs = [
    job('recent', { time: 100 }),
    job('far', { time: 500, nextSitting: 500 }),
    job('near', { time: 900, nextSitting: 120 }),
  ];
  for (const item of jobs)
    item.run = async () => {
      order.push(item.id);
    };
  await runWorkPlan(jobs, { concurrency: 1 });
  expect(order).toEqual(['near', 'far', 'recent']);
});
