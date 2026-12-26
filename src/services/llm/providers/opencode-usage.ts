import { createRetryingHttpClient } from '../../../api/http-client.js';
import { LlmUsage, QuotaWindow } from '../quota-policy.js';
import { logger } from '../../../logger.js';

const USAGE_REQUEST_TIMEOUT_MS = 15_000;

/**
 * Reads the OpenCode Go account's usage: one entry per billing window (`rolling`
 * 5 h, `weekly`, `monthly`), each with a whole-number `percent`, a `status` and
 * `resetsAt`. Measured 2026-11-04:
 *
 *   {"usage":{"rolling":{"status":"ok","percent":0,"resetsAt":"…"},
 *             "weekly":{"status":"ok","percent":1,"resetsAt":"…"},
 *             "monthly":{"status":"ok","percent":3,"resetsAt":"…"}}}
 *
 * The endpoint is **undocumented** (discovered in farion1231/cc-switch#6433) but
 * takes the ordinary API key, unlike the console's own status route, which needs a
 * browser session. It covers the whole account, so another project using the same
 * subscription is counted too. Returns undefined on any failure or unexpected
 * shape: the caller must treat unknown usage as "pause all requests".
 */
export async function fetchOpenCodeUsage(options: {
  apiKey: string;
  baseUrl: string;
}): Promise<LlmUsage | undefined> {
  try {
    const client = createRetryingHttpClient({ timeout: USAGE_REQUEST_TIMEOUT_MS });
    const response = await client.get<unknown>(new URL('usage', options.baseUrl).toString(), {
      headers: { Authorization: `Bearer ${options.apiKey}` },
    });
    const usage = parseOpenCodeUsage(response.data);
    if (!usage)
      logger.warn('OpenCode usage response had an unexpected shape; treating usage as unknown.');
    return usage;
  } catch (error) {
    logger.warn('Could not read OpenCode usage; treating it as unknown.', error);
    return undefined;
  }
}

export function parseOpenCodeUsage(body: unknown): LlmUsage | undefined {
  const usage = (body as { usage?: unknown } | null)?.usage;
  if (!usage || typeof usage !== 'object') return undefined;
  const windows: QuotaWindow[] = [];
  for (const [id, value] of Object.entries(usage)) {
    const row = value as { percent?: unknown; status?: unknown; resetsAt?: unknown } | null;
    if (
      !row ||
      typeof row.percent !== 'number' ||
      !Number.isFinite(row.percent) ||
      row.percent < 0 ||
      typeof row.status !== 'string'
    )
      return undefined;
    const state = { id, usagePercent: row.percent, exhausted: row.status !== 'ok' };
    const resetsAt = typeof row.resetsAt === 'string' ? new Date(row.resetsAt) : undefined;
    if (resetsAt && !Number.isFinite(resetsAt.getTime())) return undefined;
    if (id === 'rolling') {
      windows.push({ ...state, type: 'burst', resetsAt });
      continue;
    }
    if (!resetsAt || (id !== 'weekly' && id !== 'monthly')) return undefined;
    const startsAt = new Date(resetsAt);
    if (id === 'weekly') startsAt.setUTCDate(startsAt.getUTCDate() - 7);
    else {
      // Clamp month-end billing anniversaries to the previous month's last day.
      startsAt.setUTCDate(0);
      startsAt.setUTCDate(Math.min(resetsAt.getUTCDate(), startsAt.getUTCDate()));
    }
    windows.push({ ...state, type: 'periodic', startsAt, resetsAt });
  }
  return windows.length === 3 ? { windows } : undefined;
}
