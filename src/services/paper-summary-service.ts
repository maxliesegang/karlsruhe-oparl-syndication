import { classifyPaper, PaperRelevance } from './llm/relevance.js';
import { runLlmStepWork } from './llm/work-planner.js';
import { Tier } from './llm/priority.js';
import { config } from '../config.js';
import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { logger } from '../logger.js';
import {
  assertPaperSummary,
  buildPaperSummarySchema,
  PAPER_SUMMARY_SCHEMA_FILE_NAME,
} from '../paper-summary-contract.js';
import { stores } from '../store/index.js';
import {
  GeneratedPaperSummary,
  Meeting,
  Paper,
  PaperSummary,
  PaperSummaryKeyPointSource,
} from '../types/index.js';
import { latestValidDate } from '../dates.js';
import { createJob, Job, LlmStepWork, NO_LLM_WORK, WorkOptions } from './llm/work-queue.js';
import { isPublishablePromptVersion } from '../prompt-versions.js';
import { createTaskClient } from './llm/client.js';
import { LlmTaskMetrics } from './llm/metrics.js';
import { JsonPaperSummarizer, PaperSummarizer } from './llm/tasks/paper-summarizer.js';
import { findUngroundedNumericLiterals } from './llm/summary-grounding.js';
import { findItemReferences } from './llm/summary-item-references.js';
import { findKeyPointSource, KeyPointSourceDocument } from './llm/summary-key-point-sources.js';
import {
  buildPaperSummarySource,
  PaperSummaryConsultationContext,
  PaperSummarySource,
  splitPaperSummarySource,
} from './paper-summary-source.js';

/**
 * Share of a run's summaries the fallback model may write before the run warns.
 * A fallback answer looks like success, so without this a primary model that has
 * stopped answering stays invisible: glm-5.3-flash left 59 of ~100 October 2026
 * summaries to mimo-v2.5 while this repo still described the fallback as a
 * one-paper-a-month event.
 */
const FALLBACK_WARNING_SHARE = 0.2;

/**
 * Below this much source text the summary already says everything the paper
 * does, and every model tried pads the key points anyway — with the title, the
 * presenting office or the signatories (`papers/54395`, `papers/54549`) — even
 * when the prompt allows an empty list. Measured 2026-10-21: the 8 summarized
 * sources under 1,000 characters all had filler key points only; at ~1,200 a
 * list of grants with amounts already has real details to carry.
 */
const THIN_SOURCE_MAXIMUM_CHARACTERS = 1000;
const FALLBACK_WARNING_MINIMUM_COUNT = 3;

export interface PaperSummaryUpdateOptions extends WorkOptions {
  enabled?: boolean;
  apiKey?: string;
  promptVersion?: string;
  maximumItems?: number;
  maximumInputCharacters?: number;
  summarizer?: PaperSummarizer;
  /** Restrict generation to these exact OParl paper ids. */
  paperIds?: ReadonlySet<string>;
  /** Oldest prompt version still publishable; see `isPublishablePromptVersion`. */
  minimumPromptVersion?: string;
  relevance?: ReadonlyMap<string, PaperRelevance>;
  metrics?: LlmTaskMetrics;
}

interface PublicPaperSummarySource {
  paper: Paper;
  source: PaperSummarySource;

  /** Start of the latest sitting that consults the paper; the paper date without one. */
  latestSittingTime: number;
}

export async function writePaperSummarySchema(): Promise<void> {
  await atomicWriteFile(
    docsPath(PAPER_SUMMARY_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperSummarySchema()),
  );
}

/**
 * Refresh summaries for papers used by public agenda items and return the
 * publishable ones: current source content and a prompt version at or above the
 * minimum. Individual provider failures are fail-open: the normal feed run
 * continues and retries them next time.
 */
export async function updatePaperSummaries(
  meetings: Meeting[],
  options: PaperSummaryUpdateOptions = {},
): Promise<Map<string, PaperSummary>> {
  const { summaries, work } = preparePaperSummaries(meetings, options);
  await runLlmStepWork(work, options);
  return summaries;
}

/** Publishable results are updated in place as the planner executes jobs. */
export function preparePaperSummaries(
  meetings: Meeting[],
  options: PaperSummaryUpdateOptions = {},
): { summaries: Map<string, PaperSummary>; work: LlmStepWork } {
  const promptVersion = options.promptVersion ?? config.summaryPromptVersion;
  const maximumInputCharacters = options.maximumInputCharacters ?? config.summaryMaxInputCharacters;
  const enabled = options.enabled ?? config.generateLlmSummaries;
  const apiKey = options.apiKey ?? config.llmApiKey;
  const paperSources = collectPublicPaperSources(meetings).filter(
    ({ paper }) => !options.paperIds || options.paperIds.has(paper.id),
  );
  const minimumPromptVersion = options.minimumPromptVersion ?? config.summaryMinimumPromptVersion;
  const now = options.now?.() ?? new Date();
  const current = collectPublishableSummaries(paperSources, promptVersion, minimumPromptVersion);

  logger.info(
    `paper-summary coverage: ${current.size} publishable, ${paperSources.filter(({ source }) => source.hasExtractedText).length} eligible of ${paperSources.length} papers.`,
  );
  if (!enabled) {
    logger.info(`LLM summaries disabled; using ${current.size} current cached summary(s).`);
    return { summaries: current, work: NO_LLM_WORK };
  }
  if (!apiKey && !options.summarizer) {
    logger.warn('LLM summaries enabled but LLM_API_KEY is missing; skipping summary updates.');
    return { summaries: current, work: NO_LLM_WORK };
  }
  const metrics = options.metrics ?? new LlmTaskMetrics();
  let answeredByFallback = 0;
  let keyPointCount = 0;
  let linkedKeyPointCount = 0;
  const clientFor = (tier: Tier) =>
    options.summarizer ??
    new JsonPaperSummarizer(createTaskClient('paper-summary', apiKey, options, tier));
  const jobs: Job[] = [];
  for (const { paper, source, latestSittingTime } of paperSources) {
    if (!source.hasExtractedText) continue;
    const cached = stores.paperSummaries.getById(paper.id);
    const published = current.has(paper.id);
    if (published && cached?.promptVersion === promptVersion && !options.regenerate) continue;
    const rank = classifyPaper(
      paper,
      latestSittingTime,
      now,
      published,
      !!cached,
      options.relevance,
    );
    const job = createJob(
      {
        ...rank,
        metrics,
        task: 'paper-summary',
        run: async () => {
          const summarizer = clientFor(rank.tier);
          const generated = await summarizeSource(
            summarizer,
            buildPaperSummarySessionId(paper),
            source.heading,
            source.contextText,
            source.text,
            maximumInputCharacters,
          );
          const summary: PaperSummary = {
            id: paper.id,
            sourceHash: source.sourceHash,
            promptVersion,
            // A summarizer that fell back to a second model reports the model
            // that answered; otherwise its primary one is the right stamp.
            provider: generated.provider ?? summarizer.providerName,
            model: generated.model ?? summarizer.model,
            summary: generated.summary,
            ...withKeyPointSources(
              source.text.length < THIN_SOURCE_MAXIMUM_CHARACTERS
                ? { summary: generated.summary, keyPoints: [] }
                : generated,
              source.documents,
            ),
            generatedAt: now.toISOString(),
          };

          assertPaperSummary(summary);
          stores.paperSummaries.add(summary);
          current.set(paper.id, summary);

          keyPointCount += summary.keyPoints.length;
          linkedKeyPointCount += summary.keyPointSources?.filter(Boolean).length ?? 0;
          if (summary.model !== summarizer.model) answeredByFallback++;
        },
      },
      source.sourceHash,
      promptVersion,
      options,
    );
    if (job) jobs.push(job);
  }
  const work = {
    jobs,
    report: () => {
      const { succeeded, failed } = metrics;
      metrics.reportOutage('paper summary');
      logger.info(
        `Paper summaries: ${succeeded} generated (${answeredByFallback} by fallback), ${failed} failed, ${current.size} current; ` +
          `${linkedKeyPointCount} of ${keyPointCount} new key points linked to their source.`,
      );
      if (
        answeredByFallback >= FALLBACK_WARNING_MINIMUM_COUNT &&
        answeredByFallback > succeeded * FALLBACK_WARNING_SHARE
      ) {
        logger.warn(
          `${answeredByFallback} of ${succeeded} paper summaries came from the fallback model, ` +
            `exceeding the warning threshold. Check the primary model.`,
        );
      }
    },
  };
  return { summaries: current, work };
}

function collectPublicPaperSources(meetings: Meeting[]): PublicPaperSummarySource[] {
  const papers = new Map<
    string,
    { paper: Paper; contextsByAgendaItemId: Map<string, PaperSummaryConsultationContext> }
  >();
  for (const meeting of meetings) {
    for (const agendaItem of meeting.agendaItem ?? []) {
      if (agendaItem.public !== true || !agendaItem.number || !agendaItem.consultation) continue;
      const paper = stores.papers.getPaperByConsultationId(agendaItem.consultation);
      if (!paper) continue;
      let entry = papers.get(paper.id);
      if (!entry) {
        entry = { paper, contextsByAgendaItemId: new Map() };
        papers.set(paper.id, entry);
      }
      const consultation = (paper.consultation ?? []).find(
        (candidate) => candidate.id === agendaItem.consultation,
      );
      entry.contextsByAgendaItemId.set(agendaItem.id, {
        consultationRole: consultation?.role ?? '',
        consultationModified: consultation?.modified ?? '',
        meetingId: meeting.id,
        meetingName: meeting.name,
        meetingStart: meeting.start,
        agendaItemModified: agendaItem.modified,
      });
    }
  }
  return [...papers.values()].map(({ paper, contextsByAgendaItemId }) => {
    const contexts = [...contextsByAgendaItemId.values()];
    return {
      paper,
      source: sourceFor(paper, contexts),
      latestSittingTime:
        latestValidDate(...contexts.map((context) => context.meetingStart))?.getTime() ??
        latestValidDate(paper.date)?.getTime() ??
        0,
    };
  });
}

/**
 * A changed source always hides a summary — it may describe content that is gone.
 * An older prompt version hides it only below the minimum; see prompt-versions.ts.
 */
function collectPublishableSummaries(
  paperSources: PublicPaperSummarySource[],
  promptVersion: string,
  minimumPromptVersion: string,
): Map<string, PaperSummary> {
  const publishable = new Map<string, PaperSummary>();
  for (const { paper, source } of paperSources) {
    const cached = stores.paperSummaries.getById(paper.id);
    if (!cached || cached.sourceHash !== source.sourceHash) continue;
    if (isPublishablePromptVersion(cached.promptVersion, promptVersion, minimumPromptVersion)) {
      publishable.set(paper.id, cached);
    }
  }
  return publishable;
}

function sourceFor(paper: Paper, contexts: PaperSummaryConsultationContext[]) {
  return buildPaperSummarySource(paper, (fileId) => stores.fileContents.getById(fileId), contexts);
}

/**
 * Provider conversation id for a paper: stable across runs, chunks, reduction
 * levels and corrective retries, so the repeated prompt prefix stays cacheable.
 */
export function buildPaperSummarySessionId(paper: Paper): string {
  return `karlsruhe-paper-${recordBasename(paper.id)}`;
}

async function summarizeSource(
  summarizer: PaperSummarizer,
  sessionId: string,
  heading: string,
  contextText: string,
  sourceText: string,
  maximumInputCharacters: number,
): Promise<GeneratedPaperSummary> {
  const chunks = splitPaperSummarySource(sourceText, maximumInputCharacters);
  const partials: GeneratedPaperSummary[] = [];
  for (const chunk of chunks) {
    partials.push(
      await summarizeWithOutputChecks(summarizer, {
        sessionId,
        heading,
        contextText,
        sourceText: chunk,
        partial: false,
      }),
    );
  }
  if (partials.length === 1) return partials[0];

  // Reduce as many levels as necessary. This prevents the final synthesis of a
  // very large paper from exceeding the same request limit used for raw chunks.
  let level = partials;
  while (level.length > 1) {
    const combined = level
      .map(
        (partial, index) =>
          `Teil ${index + 1}:\n${partial.summary}\nKernpunkte:\n${renderPartialKeyPoints(partial)}`,
      )
      .join('\n\n');
    const groups = splitPaperSummarySource(combined, maximumInputCharacters);
    // Each level must shrink, or this loops — and spends a request per group —
    // forever. It cannot shrink when the partials themselves are each about half
    // the input limit; fail the paper (retried next run) rather than spin.
    if (groups.length >= level.length) {
      throw new Error(
        `Summary reduction does not converge: ${level.length} partial(s) still need ${groups.length} request(s) at ${maximumInputCharacters} characters.`,
      );
    }
    const nextLevel: GeneratedPaperSummary[] = [];
    for (const group of groups) {
      nextLevel.push(
        await summarizeWithOutputChecks(summarizer, {
          sessionId,
          heading,
          contextText,
          sourceText: group,
          partial: true,
        }),
      );
    }
    level = nextLevel;
  }
  return level[0];
}

/**
 * A partial's key points for the reduction request. Each carries its quote as a
 * `Beleg`, which the prompt tells the model to pass on unchanged — the reduction
 * input holds no document text, so without this a chunked paper's key points
 * could not be linked to a source.
 */
function renderPartialKeyPoints(partial: GeneratedPaperSummary): string {
  return partial.keyPoints
    .map((point, index) => {
      const quote = partial.keyPointQuotes?.[index];
      return quote ? `- ${point} (Beleg: „${quote}“)` : `- ${point}`;
    })
    .join('\n');
}

/**
 * Locate each key point's quote in the attachments. The field is left out when
 * nothing was found, so a summary without sources looks like one written before
 * `paper-de-v9` rather than carrying a column of nulls.
 */
function withKeyPointSources(
  generated: GeneratedPaperSummary,
  documents: readonly KeyPointSourceDocument[],
): Pick<PaperSummary, 'keyPoints' | 'keyPointSources'> {
  const sources = generated.keyPoints.map((_, index): PaperSummaryKeyPointSource | null => {
    const quote = generated.keyPointQuotes?.[index];
    return (quote && findKeyPointSource(quote, documents)) || null;
  });
  return {
    keyPoints: generated.keyPoints,
    ...(sources.some(Boolean) ? { keyPointSources: sources } : {}),
  };
}

async function summarizeWithOutputChecks(
  summarizer: PaperSummarizer,
  request: Parameters<PaperSummarizer['summarize']>[0],
): Promise<GeneratedPaperSummary> {
  const source = `${request.heading}\n${request.contextText}\n${request.sourceText}`;
  const firstAttempt = await summarizer.summarize(request);
  const ungrounded = findUngroundedNumericLiterals(firstAttempt, source);
  const itemReferences = findItemReferences(firstAttempt);
  if (ungrounded.length === 0 && itemReferences.length === 0) return firstAttempt;

  logger.debug(
    `Retrying summary after rejecting ungrounded numeric literal(s) [${ungrounded.join(', ')}] / item reference(s) [${itemReferences.join(', ')}]`,
  );
  const corrected = await summarizer.summarize({
    ...request,
    ...(ungrounded.length > 0 ? { numericLiteralsToCorrect: ungrounded } : {}),
    ...(itemReferences.length > 0 ? { itemReferencesToCorrect: itemReferences } : {}),
  });
  const stillUngrounded = findUngroundedNumericLiterals(corrected, source);
  if (stillUngrounded.length > 0) {
    throw new Error(
      `Summary contains numeric literal(s) absent from its source: ${stillUngrounded.join(', ')}`,
    );
  }
  // Unlike an invented number, a leftover "Ziffer 2" is unclear but not false,
  // so it does not cost the paper its summary.
  const stillReferenced = findItemReferences(corrected);
  if (stillReferenced.length > 0) {
    logger.warn(
      `Summary for ${request.sessionId} still references numbered paper items: ${stillReferenced.join(', ')}`,
    );
  }
  return corrected;
}
