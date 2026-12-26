import { logger } from '../../logger.js';
import { Tier } from './priority.js';
import { LlmUsage, quotaDecision, describeUsage } from './quota-policy.js';

export type LlmBudgetDecision = ReturnType<typeof quotaDecision> | 'deadline' | 'request-limit';
export class LlmBudgetStop extends Error {
  constructor(readonly decision: Exclude<LlmBudgetDecision, 'go'>) {
    super('LLM work deferred: ' + decision);
  }
}
export function createLlmDeadline(minutes: number, now = new Date()) {
  return new Date(now.getTime() + minutes * 60000);
}

const USAGE_REFRESH_MS = 120000;
const REQUESTS_PER_REFRESH = 10;

/** Queue checks do not spend a request. Only the transport reserves a slot. */
export class LlmRunBudget {
  private usage?: LlmUsage;
  private refresh?: Promise<void>;
  private expiresAt = -Infinity;
  private lastReadCount = 0;
  private count = 0;
  get requests() {
    return this.count;
  }
  constructor(
    private readonly options: {
      deadline?: Date;
      maximumRequests?: number;
      /** Omitted only for explicitly unmetered work such as targeted CLI calls. */
      readUsage?: () => Promise<LlmUsage | undefined>;
    } = {},
  ) {}

  check(tier: Tier) {
    return this.decide(tier, false);
  }
  reserve(tier: Tier) {
    return this.decide(tier, true);
  }

  private async decide(tier: Tier, reserve: boolean): Promise<LlmBudgetDecision> {
    const { deadline, maximumRequests, readUsage } = this.options;
    for (;;) {
      const now = Date.now();
      if (deadline && now >= deadline.getTime()) return 'deadline';
      if (maximumRequests !== undefined && this.count >= maximumRequests) return 'request-limit';
      if (
        readUsage &&
        (now >= this.expiresAt || this.count - this.lastReadCount >= REQUESTS_PER_REFRESH)
      ) {
        this.refresh ??= this.refreshUsage(readUsage).finally(() => {
          this.refresh = undefined;
        });
        await this.refresh;
        // Recheck the cap after every await. Other workers may have reserved slots.
        continue;
      }
      const decision = readUsage ? quotaDecision(this.usage, tier, now) : 'go';
      if (reserve && decision === 'go') this.count++;
      return decision;
    }
  }
  private async refreshUsage(read: () => Promise<LlmUsage | undefined>) {
    try {
      this.usage = await read();
    } catch {
      this.usage = undefined;
    }
    const now = Date.now();
    this.lastReadCount = this.count;
    this.expiresAt = now + USAGE_REFRESH_MS;
    if (!this.usage?.windows.length || quotaDecision(this.usage, 'immediate', now) === 'unknown') {
      this.usage = undefined;
      logger.warn(
        'Quota unavailable. Pausing all model requests until a fresh report is available.',
      );
      return;
    }
    for (const w of this.usage.windows) {
      const reset = w.resetsAt?.getTime();
      if (reset && reset > now) this.expiresAt = Math.min(this.expiresAt, reset);
    }
    logger.info('LLM account usage: ' + describeUsage(this.usage, now));
  }
}
