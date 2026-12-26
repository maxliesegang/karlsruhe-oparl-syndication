import { logger } from '../../logger.js';
import type { LlmTask } from './models.js';

export class LlmTaskMetrics {
  succeeded = 0;
  failed = 0;
  deferred = 0;
  cooldown = 0;
  requests = 0;
  retries = 0;
  fallbacks = 0;
  durationMs = 0;
  inputTokens = 0;
  outputTokens = 0;

  /** The workflow recognizes this exact phrase after publishing the feed.
   * Report once across all phases, so one bad preview cannot mask a later success. */
  reportOutage(label: string) {
    if (!this.succeeded && this.failed)
      logger.error(
        `All ${this.failed} ${label} attempt(s) failed this run. Check the provider configuration.`,
      );
  }

  report(task: LlmTask) {
    logger.info(`LLM ${task}: ${JSON.stringify(this)}`);
  }
}
