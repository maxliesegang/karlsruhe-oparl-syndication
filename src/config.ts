import dotenv from 'dotenv';

dotenv.config();

const PUBLIC_FEED_ROOT = 'https://maxliesegang.github.io/karlsruhe-oparl-syndication/';

function parseAbsoluteUrl(environmentVariable: string, value: string): string {
  try {
    return new URL(value).href;
  } catch {
    throw new Error(`${environmentVariable} must be an absolute URL: ${value}`);
  }
}

function parsePositiveInteger(environmentVariable: string, value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${environmentVariable} must be a positive integer: ${value}`);
  }
  return parsed;
}

function parseNonNegativeInteger(environmentVariable: string, value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${environmentVariable} must be a non-negative integer: ${value}`);
  }
  return parsed;
}

function parseIntegerAtLeast(environmentVariable: string, value: string, minimum: number): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < minimum) {
    throw new Error(`${environmentVariable} must be at least ${minimum}: ${value}`);
  }
  return parsed;
}

export const config = {
  // API endpoints
  // web2 mirrors the requested path prefix into every id, sub-collection link
  // and downloadUrl it emits, so the URLs it returns are reachable as given.
  // web1 serves the same data but always emits them without the `/ris/` the
  // server requires, which is why the pipeline used to rewrite every URL.
  // Keep the `/ris/oparl/` prefix here: it is what the responses inherit.
  meetingsApiUrl:
    process.env.MEETINGS_API_URL || 'https://web2.karlsruhe.de/ris/oparl/bodies/0001/meetings',
  papersApiUrl:
    process.env.PAPERS_API_URL || 'https://web2.karlsruhe.de/ris/oparl/bodies/0001/papers',
  organizationsApiUrl:
    process.env.ORGANIZATIONS_API_URL ||
    'https://web2.karlsruhe.de/ris/oparl/bodies/0001/organizations',

  // Feed metadata
  feedTitle: process.env.FEED_TITLE || 'Alle Tagesordnungspunkte',
  feedDescription:
    process.env.FEED_DESCRIPTION ||
    'Feed der Tagesordnungspunkte aus den Sitzungen aller Karlsruher Gremien',
  feedId: parseAbsoluteUrl('FEED_ID', process.env.FEED_ID || PUBLIC_FEED_ROOT),
  feedBaseUrl: parseAbsoluteUrl('FEED_LINK', process.env.FEED_LINK || PUBLIC_FEED_ROOT),
  feedLanguage: process.env.FEED_LANGUAGE || 'de',
  feedCopyright: process.env.FEED_COPYRIGHT || 'Kein Copyright',
  feedFileName: process.env.FEED_FILENAME || 'tagesordnungspunkte.xml',
  recentFeedFileName: process.env.FEED_FILENAME_RECENT || 'tagesordnungspunkte-recent.xml',
  feedMaxItemCount: parsePositiveInteger('FEED_MAX_ITEMS', process.env.FEED_MAX_ITEMS || '500'),

  // Author info
  authorName: process.env.AUTHOR_NAME || 'Maximilian Liesegang',
  authorEmail: process.env.AUTHOR_EMAIL || 'feeds@liesegang.io',
  authorUrl: parseAbsoluteUrl(
    'AUTHOR_LINK',
    process.env.AUTHOR_LINK || 'https://github.com/maxliesegang',
  ),

  // Feature flags
  extractPdfText: process.env.EXTRACT_PDF_TEXT !== 'false',
  followPagination: process.env.FETCH_ALL_PAGES !== 'false',
  generateLlmSummaries: process.env.GENERATE_LLM_SUMMARIES === 'true',

  // LLM paper summaries. The default endpoint is OpenCode Go's OpenAI-compatible API.
  llmApiKey: process.env.LLM_API_KEY || '',
  llmBaseUrl: parseAbsoluteUrl(
    'LLM_BASE_URL',
    process.env.LLM_BASE_URL || 'https://opencode.ai/zen/go/v1/',
  ),
  // `npm run models` lists what the endpoint currently serves; AGENTS.md records
  // what was measured. mimo-v2.6-pro answered 33 of 34 bake-off papers (p50 ~18 s)
  // on 2026-10-21, while glm-5.3-flash, the previous default, returned nothing on
  // most requests and left 59 of ~100 October summaries to the fallback.
  llmModel: process.env.LLM_MODEL || 'mimo-v2.6-pro',
  // Tried once after the primary model has returned nothing three times, so a
  // paper that one model cannot answer still gets a summary. Set empty to fail
  // instead; every record names the model that actually answered. qwen3.8-flash
  // answered 15 of 15 bake-off papers on 2026-10-21, including the three the
  // primary had left empty that day, and comes from a different model family
  // than the primary: mimo-v2.5 had returned nothing on two of those right
  // after mimo-v2.6-pro did. It is slow (p50 131 s), which is acceptable only
  // because it answers the rare paper the primary cannot.
  llmFallbackModel:
    process.env.LLM_FALLBACK_MODEL === undefined ? 'qwen3.8-flash' : process.env.LLM_FALLBACK_MODEL,
  // v6 summarizes substance only; the feed renders each meeting's own result.
  // v8 shortens the summary to a two-sentence preview and moves details into
  // key points that must not repeat it.
  summaryPromptVersion: process.env.SUMMARY_PROMPT_VERSION || 'paper-de-v9',
  // The oldest prompt version whose summaries may still be published until they are
  // regenerated (see prompt-versions.ts). Decide it with every bump: leave it for a
  // style change, raise it when old texts would now be wrong. v7 is the floor
  // because v5 stated one sitting's outcome on every other sitting's entry and v6
  // still opened in decision voice from the scheduling table; v8 only shortened.
  summaryMinimumPromptVersion: process.env.SUMMARY_MINIMUM_PROMPT_VERSION || 'paper-de-v7',
  // Summarize papers of any age. Off: papers whose latest sitting is older than
  // `summaryBackfillDays` keep the summaries they have, but get no new ones and no
  // prompt upgrades.
  summaryArchiveBackfill: process.env.SUMMARY_ARCHIVE_BACKFILL === 'true',
  // Separate from the window below, which exempts papers from quota pacing: at 1000
  // days a prompt bump would spend more than a month's quota before new papers.
  summaryBackfillDays: parsePositiveInteger(
    'SUMMARY_BACKFILL_DAYS',
    process.env.SUMMARY_BACKFILL_DAYS || '1000',
  ),
  // Papers whose latest sitting is at most this many days old are summarized first;
  // older ones only with capacity a run has left over. Measured from the sitting,
  // not the paper date, so an old Vorlage back on the agenda counts as current.
  summaryWindowDays: parsePositiveInteger(
    'SUMMARY_WINDOW_DAYS',
    process.env.SUMMARY_WINDOW_DAYS || '400',
  ),
  // Safety margin, in percentage points, of the archive pacing line (see
  // llm-budget.ts): weekly and monthly usage may reach (100 + m) x elapsed share - m,
  // i.e. nothing right after a reset and everything just before the next one; the
  // rolling 5 h window gets a flat 100 - m. Current papers are not paced.
  llmArchiveMarginPercent: parseNonNegativeInteger(
    'LLM_ARCHIVE_MARGIN_PERCENT',
    process.env.LLM_ARCHIVE_MARGIN_PERCENT || '10',
  ),
  summaryMaxItemsPerRun: parseNonNegativeInteger(
    'SUMMARY_MAX_ITEMS_PER_RUN',
    process.env.SUMMARY_MAX_ITEMS_PER_RUN || '100',
  ),
  // Not limited by the model's context window, and only by payoff and request
  // duration. Measured over the 356 papers dated 2026+ that carry extracted text: p90
  // is 44k chars, p95 is 71k and only 10 papers exceed 100k, so this affects only the
  // Haushalt and statistics tail, where chunk-then-synthesize beats one giant request
  // whose middle gets skimmed anyway. Keep this in step with summaryRequestTimeoutMs:
  // prefill is linear in input, the largest single request has to finish inside that
  // timeout, and a timeout is a hard failure where chunking merely degrades. It was
  // 400k until mimo-v2.6-pro became the default: that model answered a 222k-char
  // paper in 30 s but timed out at 240 s on a 355k-char one.
  summaryMaxInputCharacters: parseIntegerAtLeast(
    'SUMMARY_MAX_INPUT_CHARS',
    process.env.SUMMARY_MAX_INPUT_CHARS || '150000',
    10_000,
  ),
  summaryConcurrency: parsePositiveInteger(
    'SUMMARY_CONCURRENCY',
    process.env.SUMMARY_CONCURRENCY || '2',
  ),
  // Wall-clock minutes one run may spend on LLM work (summaries, then meeting
  // previews). Each step starts no new request after it; the rest waits for the next
  // run. This bounds the run time; SUMMARY_MAX_ITEMS_PER_RUN bounds the cost. A
  // normal scheduled run needs a few minutes, so 45 only matters on a bad day — a
  // slow provider or a prompt bump that invalidates the cache.
  llmBudgetMinutes: parsePositiveInteger(
    'LLM_BUDGET_MINUTES',
    process.env.LLM_BUDGET_MINUTES || '45',
  ),
  // Only catches a hung request; the run is bounded by llmBudgetMinutes. Covers the
  // SDK's own retries too (a numeric `timeout` is a total). It used to be 240000 and
  // doubled as the run's time budget, which never held: one paper can send chunks x
  // reduction levels x empty-response retries x a corrective retry.
  summaryRequestTimeoutMs: parsePositiveInteger(
    'SUMMARY_REQUEST_TIMEOUT_MS',
    process.env.SUMMARY_REQUEST_TIMEOUT_MS || '900000',
  ),

  // Which named places a paper actually affects (docs/paper-orte.json). Runs with the
  // summaries (GENERATE_LLM_SUMMARIES, same key, model, fallback and request timeout)
  // under the run's shared LLM budget, after the summaries and meeting previews:
  // papers whose latest sitting is inside summaryWindowDays first, the archive only
  // on spare quota. The item cap bounds what one run pays for, like the summaries'.
  locationJudgmentPromptVersion: process.env.LOCATION_JUDGMENT_PROMPT_VERSION || 'location-de-v3',
  // Oldest prompt version whose judgments are still published; see
  // isPublishablePromptVersion. v2 is the floor because v1 split one measure's list
  // of sites arbitrarily between affected and context, which a map shows as wrong.
  locationJudgmentMinimumPromptVersion:
    process.env.LOCATION_JUDGMENT_MINIMUM_PROMPT_VERSION || 'location-de-v2',
  locationJudgmentMaxItemsPerRun: parseNonNegativeInteger(
    'LOCATION_JUDGMENT_MAX_ITEMS_PER_RUN',
    process.env.LOCATION_JUDGMENT_MAX_ITEMS_PER_RUN || '100',
  ),

  // The monthly Stadtteil/stadtweit rollup spike's model budget, separate from
  // per-paper summaries and defaulting to a stronger model. There are ~90 rollup
  // calls a month against ~3,000 paper summaries, so the cost difference is
  // marginal, while the task — selecting and framing the politically significant
  // items out of a whole month's papers — is the one that rewards capability.
  // Stronger models on this endpoint are also far slower, so the timeout is its own
  // setting rather than a reuse of the summary one.
  //
  // Meeting previews no longer read DIGEST_MODEL; they run on LLM_MODEL, because a
  // preview only rewrites a handful of already-grounded per-paper summaries for one
  // sitting. They still share the timeout below.
  //
  // The generous default is deliberate: a timeout costs the whole digest until the
  // next run, while waiting costs nearly nothing on a handful of calls a day. It is
  // far above the observed worst case — re-measured 2026-09-14, the largest input in
  // the archive (103 KiB, the 28 July Gemeinderat) finished in 45s and district-sized
  // pools in 7-11s. Earlier measurements of 87-300s on the same model were provider
  // jitter that has not recurred; trim this only once a longer series confirms that.
  digestModel: process.env.DIGEST_MODEL || 'mimo-v2.5-pro',
  digestRequestTimeoutMs: parsePositiveInteger(
    'DIGEST_REQUEST_TIMEOUT_MS',
    process.env.DIGEST_REQUEST_TIMEOUT_MS || '900000',
  ),

  // Meeting previews. On by default, like PDF extraction and pagination: a preview
  // costs one LLM_MODEL call over text the per-paper summary step already paid for,
  // it is capped at meetingDigestMaxItemsPerRun, and only runs at all on a day that
  // has a sitting due at a lead time. Set GENERATE_MEETING_DIGESTS=false to opt out.
  // A missing LLM_API_KEY still skips the step without failing the run, and
  // `--no-summaries` forces it off along with the summaries it composes.
  generateMeetingDigests: process.env.GENERATE_MEETING_DIGESTS !== 'false',
  meetingDigestPromptVersion: process.env.MEETING_DIGEST_PROMPT_VERSION || 'meeting-de-v2',
  // One sitting due at one lead time is one call. A busy council day can put several
  // committees on the same date, so this bounds a run the way SUMMARY_MAX_ITEMS_PER_RUN
  // bounds the summary step.
  meetingDigestMaxItemsPerRun: parseNonNegativeInteger(
    'MEETING_DIGEST_MAX_ITEMS_PER_RUN',
    process.env.MEETING_DIGEST_MAX_ITEMS_PER_RUN || '8',
  ),
  meetingDigestFeedFileName: process.env.MEETING_DIGEST_FEED_FILENAME || 'sitzungsvorschau.xml',

  // Rate limiting
  requestIntervalMs: Number.parseInt(process.env.REQUEST_DELAY || '1000', 10),
  fullReconciliationIntervalDays: parsePositiveInteger(
    'FULL_RECONCILIATION_INTERVAL_DAYS',
    process.env.FULL_RECONCILIATION_INTERVAL_DAYS || '7',
  ),

  // PDF download limits (guard against hung servers and oversized files stalling the queue)
  pdfDownloadTimeoutMs: parsePositiveInteger(
    'PDF_DOWNLOAD_TIMEOUT_MS',
    process.env.PDF_DOWNLOAD_TIMEOUT_MS || '30000',
  ),
  pdfMaxContentBytes: parsePositiveInteger(
    'PDF_MAX_CONTENT_BYTES',
    process.env.PDF_MAX_CONTENT_BYTES || String(50 * 1024 * 1024),
  ),

  // Roll calls (paper-vote-index-service.ts). A panel takes about two seconds of text
  // recognition per worker, so the ~2,500 files of the archive are read over the first
  // eight or so runs; afterwards a council sitting adds a few dozen. 0 turns it off.
  votePanelMaxFilesPerRun: parseNonNegativeInteger(
    'VOTE_PANEL_MAX_FILES_PER_RUN',
    process.env.VOTE_PANEL_MAX_FILES_PER_RUN || '300',
  ),
  votePanelConcurrency: parsePositiveInteger(
    'VOTE_PANEL_CONCURRENCY',
    process.env.VOTE_PANEL_CONCURRENCY || '2',
  ),
};
