import { stores } from '../store/index.js';
import { buildAgendaFeed, writeFullFeed, writeRecentFeed } from '../feed.js';
import { writeFilteredFeeds } from '../filtered-feeds.js';
import { LANDING_PAGE_FILE_NAME, writeLandingPage } from '../landing-page.js';
import { synchronizeMeetings, synchronizeOrganizations, synchronizePapers } from '../api/index.js';
import { config } from '../config.js';
import {
  createPaperDistrictResolver,
  PAPER_DISTRICT_INDEX_FILE_NAME,
  PaperDistrictIndex,
  updatePaperDistrictIndex,
} from './paper-district-index-service.js';
import { createLlmDeadline, LlmRunBudget } from '../llm-budget.js';
import { fetchOpenCodeUsage } from './llm/opencode-usage.js';
import { logger } from '../logger.js';
import { resolveMissingConsultationPapers } from './consultation-resolution-service.js';
import { readJsonFromDocs, writeJsonToDocs } from '../docs-files.js';
import { buildAgendaItemRecords } from './agenda-item-record-service.js';
import {
  buildPaperSubmitterIndex,
  createPaperSubmitterResolver,
  PAPER_SUBMITTER_INDEX_FILE_NAME,
  PaperSubmitterIndex,
  writePaperSubmitterIndex,
} from './paper-submitter-index-service.js';
import {
  buildPaperRelationIndex,
  PAPER_RELATION_INDEX_FILE_NAME,
  writePaperRelationIndex,
} from './paper-relation-index-service.js';
import {
  buildPaperSimilarityIndex,
  PAPER_SIMILARITY_INDEX_FILE_NAME,
  writePaperSimilarityIndex,
} from './paper-similarity-index-service.js';
import { updatePaperSummaries } from './paper-summary-service.js';
import { readLocationGazetteer } from '../location-gazetteer.js';
import {
  buildPaperLocationIndex,
  buildPaperLocationSources,
  PAPER_LOCATION_INDEX_FILE_NAME,
  writePaperLocationIndex,
} from './paper-location-index-service.js';
import { updatePaperLocationJudgments } from './paper-location-judgment-service.js';
import { updateMeetingDigests } from './meeting-digest-service.js';
import { writeMeetingDigestFeed } from '../meeting-digest-feed.js';
import { MeetingDigest, PaperLocationJudgment, PaperSummary } from '../types/index.js';

interface GenerationManifest {
  version: number;
  completedAt: string;
  fullReconciliationAt?: string;
  artifacts: string[];
}

/**
 * Runs the fetch steps best-effort: a failure in one (an exhausted-retry 5xx, a
 * 401 on the collection) is logged and the pipeline continues so the remaining
 * steps still run and the archive still persists what was gathered. Returns
 * whether any step failed so the caller can decide not to mark a full
 * reconciliation as complete.
 */
async function refreshOParlData(
  forceFullReconciliation: boolean,
): Promise<{ hadFailures: boolean }> {
  logger.info('Fetching data from OParl API...');

  const steps: Array<{ name: string; run: () => Promise<unknown> }> = [
    { name: 'organizations', run: () => synchronizeOrganizations() },
    {
      name: 'meetings',
      run: () =>
        synchronizeMeetings(
          forceFullReconciliation ? undefined : stores.meetings.getIncrementalSyncStart(),
        ),
    },
    {
      name: 'papers',
      run: () =>
        synchronizePapers(
          forceFullReconciliation ? undefined : stores.papers.getIncrementalSyncStart(),
        ),
    },
    {
      name: 'consultations',
      run: () => resolveMissingConsultationPapers(stores.meetings.getAll()),
    },
  ];

  const failed: string[] = [];
  for (const step of steps) {
    try {
      await step.run();
    } catch (error) {
      failed.push(step.name);
      logger.error(
        `Failed to synchronize ${step.name}: ${(error as Error).message}. ` +
          'Continuing with the data gathered so far.',
      );
    }
  }

  if (failed.length > 0) {
    logger.warn(
      `OParl sync completed with failures in: ${failed.join(', ')}. Persisting partial ` +
        'progress; the feed reflects previously archived data plus what was fetched this run.',
    );
  }
  logger.info('Finished fetching data.');
  return { hadFailures: failed.length > 0 };
}

async function buildAndWriteFeeds(
  paperSummaries: Map<string, PaperSummary>,
  districtIndex: PaperDistrictIndex,
  submitterIndex: PaperSubmitterIndex,
  meetingDigests: MeetingDigest[],
): Promise<void> {
  logger.info('Generating feed...');
  const meetings = stores.meetings.getAll();
  await writePaperSubmitterIndex(submitterIndex);
  const records = buildAgendaItemRecords(meetings, {
    // The same in-memory index that was just published, rather than a re-read of the
    // file, so the artifact and the feed categories cannot drift apart.
    resolvePaperDistricts: createPaperDistrictResolver(districtIndex),
    resolvePaperSummary: (paper) => paperSummaries.get(paper.id),
    resolvePaperSubmitters: createPaperSubmitterResolver(submitterIndex),
  });
  // No run-clock argument: feed construction uses a deterministic fallback so an unchanged
  // dataset produces a byte-identical feed (minimal git churn, working conditional GETs).
  const feed = buildAgendaFeed(records.slice(0, config.feedMaxItemCount));
  await writeFullFeed(feed);
  await writeRecentFeed(feed);
  const filteredFeeds = await writeFilteredFeeds(records);
  const digestFeed = await writeMeetingDigestFeed(meetingDigests);
  // The landing page is generated from what this run actually wrote, so a newly
  // published feed or artifact can never go unlinked the way it did while the page
  // was hand-maintained.
  await writeLandingPage({
    filteredFeeds,
    fullFeedEntryCount: feed.items.length,
    meetingDigestEntryCount: digestFeed.items.length,
  });
  logger.info(`Main feeds saved as ${config.feedFileName} and ${config.recentFeedFileName}`);
}

/**
 * Orchestrates the full feed generation pipeline:
 * 1. Load cached data from disk
 * 2. Fetch updates from the API
 * 3. Generate and save the feed
 * 4. Persist updated data to disk
 */
export interface FeedGenerationOptions {
  clearCache?: boolean;
  /**
   * Overrides `GENERATE_LLM_SUMMARIES` for this run. `false` skips every provider
   * call — and the billing that comes with it — while the rest of the pipeline runs
   * normally and already-cached summaries still reach the feed. Left undefined, the
   * configured value applies.
   */
  generateSummaries?: boolean;
  /**
   * Work on the committed archive only: no OParl request and no PDF download. The
   * enrichment, LLM and render steps run as usual, and the sync cursors and the
   * reconciliation checkpoint stay where they are. For checking a change locally
   * without loading Karlsruhe's servers.
   */
  skipFetch?: boolean;
}

export async function runFeedGeneration(options: FeedGenerationOptions = {}): Promise<void> {
  const previousManifest = await readJsonFromDocs<GenerationManifest>('generation-manifest.json');
  const reconciliationIntervalMs = config.fullReconciliationIntervalDays * 24 * 60 * 60 * 1000;
  const lastFullReconciliation = previousManifest?.fullReconciliationAt
    ? new Date(previousManifest.fullReconciliationAt).getTime()
    : Number.NaN;
  const reconciliationDue =
    !Number.isFinite(lastFullReconciliation) ||
    Date.now() - lastFullReconciliation >= reconciliationIntervalMs;
  const forceFullReconciliation =
    !options.skipFetch && (options.clearCache === true || reconciliationDue);
  if (options.skipFetch) {
    // Loading the stores would otherwise schedule extraction for files that lack text.
    config.extractPdfText = false;
  }

  // A full reconciliation must still merge into the persisted add-only archive.
  // Skipping the load made records that were temporarily restricted or omitted by
  // the API look like orphans during persistence, contradicting the archive contract.
  await stores.loadFromDisk();
  logger.info('Loaded store data from disk');
  if (options.clearCache) {
    logger.info('Incremental cursors ignored; performing a full reconciliation');
  }
  if (forceFullReconciliation) {
    logger.info('Performing authoritative meeting and paper reconciliation');
  }
  let hadFailures = false;
  if (options.skipFetch) {
    logger.info('Skipping the OParl fetch; working on the committed archive.');
  } else {
    ({ hadFailures } = await refreshOParlData(forceFullReconciliation));
  }
  // Refresh the enrichment before building feeds so changed papers and newly extracted
  // text are reflected in Stadtteil categories during the same generation run.
  await stores.fileContents.waitForPendingExtractions();
  const districtIndex = await updatePaperDistrictIndex();
  // Built once and used for the published artifact, the feeds and the meeting
  // previews, so a viewer reading docs/paper-submitters.json can never disagree
  // with a feed category or with what a preview names as the submitter.
  const submitterIndex = buildPaperSubmitterIndex();
  // Published only; nothing in the feeds reads it yet.
  const relationIndex = buildPaperRelationIndex();
  await writePaperRelationIndex(relationIndex);
  await writePaperSimilarityIndex(buildPaperSimilarityIndex(relationIndex));
  const llmBudget = createRunLlmBudget();
  let paperSummaries = new Map<string, PaperSummary>();
  try {
    paperSummaries = await updatePaperSummaries(stores.meetings.getAll(), {
      enabled: options.generateSummaries,
      budget: llmBudget,
    });
  } catch (error) {
    logger.warn('Paper summary refresh failed; continuing without LLM summaries.', error);
  }
  // Extracted once and shared, so the published places are exactly the candidates
  // the model judged. Judgments are fail-open per paper; the index itself is not.
  const gazetteer = await readLocationGazetteer();
  const locationSources = buildPaperLocationSources(gazetteer);
  let locationJudgments = new Map<string, PaperLocationJudgment>();
  try {
    locationJudgments = await updatePaperLocationJudgments(locationSources, {
      enabled: options.generateSummaries,
    });
  } catch (error) {
    logger.warn('Location judgment refresh failed; publishing title evidence only.', error);
  }
  await writePaperLocationIndex(
    buildPaperLocationIndex(locationSources, locationJudgments, gazetteer),
  );
  // Composed from the summaries the step above certified as current, so a preview
  // can never carry text the feed itself suppresses as stale.
  let meetingDigests: MeetingDigest[] = [];
  try {
    meetingDigests = await updateMeetingDigests(stores.meetings.getAll(), paperSummaries, {
      enabled: options.generateSummaries === false ? false : undefined,
      budget: llmBudget,
      resolvePaperDistricts: createPaperDistrictResolver(districtIndex),
      resolvePaperSubmitters: createPaperSubmitterResolver(submitterIndex),
    });
  } catch (error) {
    logger.warn('Meeting digest refresh failed; continuing without previews.', error);
  }
  await buildAndWriteFeeds(paperSummaries, districtIndex, submitterIndex, meetingDigests);
  await stores.saveToDisk();
  logger.info('Saved store data to disk');

  // Only advance the reconciliation checkpoint when a full reconciliation actually
  // completed cleanly. A failed full run carries the previous timestamp forward (or
  // leaves it unset), so the next run treats reconciliation as still due and retries
  // instead of skipping it for the whole interval. This also avoids the previous
  // non-null-assertion crash when no prior manifest existed.
  const reconciliationCompleted = forceFullReconciliation && !hadFailures;
  const fullReconciliationAt = reconciliationCompleted
    ? new Date().toISOString()
    : previousManifest?.fullReconciliationAt;

  await writeJsonToDocs(
    {
      version: 2,
      completedAt: new Date().toISOString(),
      fullReconciliationAt,
      artifacts: [
        LANDING_PAGE_FILE_NAME,
        config.feedFileName,
        config.recentFeedFileName,
        'feed-index.json',
        'gremien/',
        'stadtteile/',
        'meetings/',
        'papers/',
        'consultations.json',
        'consultation-resolution-failures.json',
        'organizations.json',
        'file-contents/',
        PAPER_DISTRICT_INDEX_FILE_NAME,
        PAPER_SUBMITTER_INDEX_FILE_NAME,
        PAPER_RELATION_INDEX_FILE_NAME,
        PAPER_SIMILARITY_INDEX_FILE_NAME,
        PAPER_LOCATION_INDEX_FILE_NAME,
        'summaries/',
        'locations/',
        config.meetingDigestFeedFileName,
        'digests/meetings/',
      ],
    },
    'generation-manifest.json',
  );
  logger.info('Published generation manifest');
}

/**
 * One budget for every LLM step of this run (see `LlmRunBudget`): the time budget
 * starts now, and the account's quota is read from the OpenCode usage endpoint, only
 * once a step actually wants to send a request.
 */
function createRunLlmBudget(): LlmRunBudget {
  const apiKey = config.llmApiKey;
  return new LlmRunBudget({
    deadline: createLlmDeadline(config.llmBudgetMinutes),
    readUsage: apiKey
      ? () => fetchOpenCodeUsage({ apiKey, baseUrl: config.llmBaseUrl })
      : undefined,
    marginPercent: config.llmArchiveMarginPercent,
  });
}
