import { afterEach, it, expect, vi } from 'vitest';
import { threshold, quotaDecision, QuotaWindow } from '../src/services/llm/quota-policy.js';
import { LlmRunBudget } from '../src/services/llm/budget.js';
import { TIERS } from '../src/services/llm/priority.js';
import { parseOpenCodeUsage } from '../src/services/llm/providers/opencode-usage.js';
afterEach(() => vi.useRealTimers());
const report = {
  usage: {
    rolling: { status: 'ok', percent: 0 },
    weekly: { status: 'ok', percent: 20, resetsAt: '2026-11-09T00:00:00Z' },
    monthly: { status: 'ok', percent: 3, resetsAt: '2026-11-25T12:00:00Z' },
  },
};
const burst: QuotaWindow = { id: '5h', type: 'burst', usagePercent: 5 };

it('normalizes calendar months, weeks and burst limits and rejects incomplete reports', () => {
  const usage = parseOpenCodeUsage(report)!;
  expect(usage.windows.map((w) => w.type)).toEqual(['burst', 'periodic', 'periodic']);
  const now = Date.parse('2026-11-04T12:00:00Z');
  expect(threshold(usage.windows[2], 'horizon', now)).toBeCloseTo((120 * 10) / 31 - 20);
  expect(threshold(usage.windows[1], 'immediate', now)).toBeCloseTo((90 * 2.5) / 7 + 10);
  expect(quotaDecision(usage, 'immediate', now)).toBe('go');
  expect(quotaDecision(usage, 'backlog', now)).toBe('paced');
  expect(parseOpenCodeUsage({ usage: { weekly: report.usage.weekly } })).toBeUndefined();
  expect(
    parseOpenCodeUsage({
      usage: { ...report.usage, monthly: { ...report.usage.monthly, resetsAt: 'bad' } },
    }),
  ).toBeUndefined();
  expect(parseOpenCodeUsage(null)).toBeUndefined();
});

it('supports arbitrary overlapping cycles, clamps margins and observes the strictest limit', () => {
  const daily: QuotaWindow = {
    type: 'periodic',
    id: 'daily',
    startsAt: new Date(0),
    resetsAt: new Date(86400000),
    usagePercent: 25,
  };
  expect(TIERS.map((t) => threshold(daily, t, 0))).toEqual([10, 0, 0, 0]);
  expect(TIERS.map((t) => threshold(daily, t, 43200000))).toEqual([55, 40, 30, 20]);
  expect(TIERS.map((t) => threshold(burst, t, 0))).toEqual([90, 80, 60, 40]);
  const quarterly = { ...daily, id: 'quarterly', resetsAt: new Date(90 * 86400000) };
  expect(quotaDecision({ windows: [daily, burst] }, 'horizon', 43200000)).toBe('go');
  expect(quotaDecision({ windows: [daily, quarterly] }, 'horizon', 43200000)).toBe('paced');
  expect(quotaDecision({ windows: [daily] }, 'immediate', 86400000)).toBe('unknown');
  expect(quotaDecision({ windows: [] }, 'immediate', 0)).toBe('unknown');
  expect(quotaDecision({ windows: [{ ...burst, exhausted: true }] }, 'immediate', 0)).toBe(
    'exhausted',
  );
});

it('reserves atomically and refreshes once per ten requests across concurrent workers', async () => {
  const readUsage = vi.fn(async () => ({ windows: [burst] }));
  const budget = new LlmRunBudget({ readUsage, maximumRequests: 23 });
  await Promise.all(Array.from({ length: 50 }, () => budget.check('horizon')));
  expect(readUsage).toHaveBeenCalledOnce();
  const decisions = await Promise.all(Array.from({ length: 50 }, () => budget.reserve('horizon')));
  expect(decisions.filter((d) => d === 'go')).toHaveLength(23);
  expect(decisions.filter((d) => d === 'request-limit')).toHaveLength(27);
  expect(readUsage).toHaveBeenCalledTimes(3);
  expect(budget.requests).toBe(23);
});

it('fails closed at expiry and resumes on fresh usage', async () => {
  vi.useFakeTimers();
  const readUsage = vi
    .fn()
    .mockResolvedValueOnce({ windows: [burst] })
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ windows: [burst] });
  const budget = new LlmRunBudget({ readUsage });
  expect(await budget.reserve('immediate')).toBe('go');
  vi.advanceTimersByTime(120000);
  expect(await budget.reserve('immediate')).toBe('unknown');
  vi.advanceTimersByTime(120000);
  expect(await budget.reserve('immediate')).toBe('go');
  expect(budget.requests).toBe(2);
});

it('checks the deadline again when usage returns', async () => {
  const deadline = new Date(Date.now() + 60000);
  const budget = new LlmRunBudget({
    deadline,
    readUsage: async () => {
      deadline.setTime(0);
      return { windows: [burst] };
    },
  });
  expect(await budget.reserve('immediate')).toBe('deadline');
});

it('refreshes at a billing reset and enforces rolling provider limits independently', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(100));
  const rolling: QuotaWindow = {
    type: 'rolling',
    id: 'seven-days',
    usagePercent: 50,
    limits: { immediate: 80, horizon: 50, backlog: 30, maintenance: 20 },
  };
  const readUsage = vi
    .fn()
    .mockResolvedValueOnce({ windows: [{ ...burst, resetsAt: new Date(200) }] })
    .mockResolvedValue({ windows: [rolling] });
  const budget = new LlmRunBudget({ readUsage });
  expect(await budget.check('horizon')).toBe('go');
  vi.advanceTimersByTime(100);
  expect(await budget.check('horizon')).toBe('paced');
  expect(await budget.check('immediate')).toBe('go');
  expect(readUsage).toHaveBeenCalledTimes(2);
});
