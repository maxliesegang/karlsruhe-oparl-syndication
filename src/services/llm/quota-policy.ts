import { config } from '../../config.js';
import { Tier, TIERS } from './priority.js';

type WindowState = { id: string; usagePercent: number; exhausted?: boolean };
export type QuotaWindow = WindowState &
  (
    | { type: 'periodic'; startsAt: Date; resetsAt: Date }
    | { type: 'burst'; resetsAt?: Date }
    | { type: 'rolling'; limits: Record<Tier, number>; resetsAt?: Date }
  );
export interface LlmUsage {
  windows: QuotaWindow[];
}
const burstLimits = { immediate: 90, horizon: 80, backlog: 60, maintenance: 40 };

export function threshold(
  window: QuotaWindow,
  tier: Tier,
  now: number,
  margins = config.llmMargins,
) {
  if (window.type === 'burst') return burstLimits[tier];
  if (window.type === 'rolling') return window.limits[tier];
  const elapsed =
    (now - window.startsAt.getTime()) / (window.resetsAt.getTime() - window.startsAt.getTime());
  return Math.max(0, Math.min(100, (100 + margins[tier]) * elapsed - margins[tier]));
}

export function quotaDecision(usage: LlmUsage | undefined, tier: Tier, now: number) {
  if (!usage?.windows.length) return 'unknown';
  let paced = false;
  for (const window of usage.windows) {
    if (!Number.isFinite(window.usagePercent) || window.usagePercent < 0) return 'unknown';
    if (window.exhausted || window.usagePercent >= 100) return 'exhausted';
    if (
      window.type === 'periodic' &&
      !(window.startsAt.getTime() <= now && now < window.resetsAt.getTime())
    )
      return 'unknown';
    const limit = threshold(window, tier, now);
    if (!Number.isFinite(limit) || limit < 0 || limit > 100) return 'unknown';
    if (window.usagePercent >= limit) paced = true;
  }
  return paced ? 'paced' : 'go';
}

export function describeUsage(usage: LlmUsage, now: number) {
  return usage.windows
    .map(
      (w) =>
        w.id +
        ' ' +
        w.usagePercent +
        '% (' +
        TIERS.map((t) => t + ' ' + threshold(w, t, now).toFixed(1) + '%').join(', ') +
        ')',
    )
    .join('; ');
}
