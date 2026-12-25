import { mapUnits } from '../locations/spatial.js';
import { createHash } from 'node:crypto';
import { config } from '../config.js';
import { latestValidDate } from '../dates.js';
import { canonicalStringify, recordBasename } from '../docs-files.js';
import { isSubstantiveDocumentName } from '../karlsruhe-districts.js';
import { LlmRunBudget } from '../llm-budget.js';
import {
  classifyLlmWork,
  compareLlmWorkPriority,
  createLlmStepWork,
  LlmStepWork,
  NO_LLM_WORK,
  PrioritizedLlmWorkItem,
  runLlmStepWork,
} from '../llm-work-queue.js';
import { logger } from '../logger.js';
import { selectLocationCandidates } from '../locations/selection.js';
import { ExtractedPaperLocation } from '../paper-locations.js';
import { isPublishablePromptVersion } from '../prompt-versions.js';
import { stores } from '../store/index.js';
import { Paper, PaperLocationJudgment } from '../types/index.js';
import { OpenCodePaperLocationJudge } from './llm/opencode-paper-location-judge.js';
import { PaperLocationCandidateInput, PaperLocationJudge } from './llm/paper-location-judge.js';
import { findTemplateAbstract } from './paper-document-template.js';
import { PaperLocationSource } from './paper-location-index-service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAXIMUM_ABSTRACT_CHARACTERS = 2000;
const MAXIMUM_QUOTE_CHARACTERS = 360;

const KIND_LABELS: Record<ExtractedPaperLocation['kind'], string> = {
  street: 'Straße',
  square: 'Platz',
  school: 'Schule',
  place: 'Ort',
  building: 'Gebäude oder Einrichtung',
  park: 'Grünfläche',
  transit: 'Bahnhof',
  water: 'Gewässer',
  address: 'Adresse',
};

export interface PaperLocationJudgmentInput {
  sourceHash: string;
  heading: string;
  contextText: string;
  candidates: PaperLocationCandidateInput[];
  /** Candidate id (`O1`) → the extraction's location key. */
  keysById: Map<string, string>;
}

/**
 * Exactly what the model sees, hashed. Generic timestamps are not part of it, so a
 * re-fetched paper with unchanged text and candidates is never judged twice. Nor is
 * the prompt version, as for the summaries: whether an older version may still be
 * published is decided by the minimum version, not by a changed hash.
 */
export function buildPaperLocationJudgmentInput({
  paper,
  attachments,
  extraction,
}: PaperLocationSource): PaperLocationJudgmentInput | undefined {
  const { candidates: locations } = selectLocationCandidates(extraction.locations);
  if (locations.length === 0) return undefined;

  const keysById = new Map<string, string>();
  const candidates = locations.map((location, index) => {
    const id = `O${index + 1}`;
    keysById.set(id, location.key);
    return {
      id,
      name: location.name,
      kind: KIND_LABELS[location.kind],
      quotes: location.evidence.map(({ quote }) =>
        quote.replace(/\s+/g, ' ').trim().slice(0, MAXIMUM_QUOTE_CHARACTERS),
      ),
    };
  });
  const abstract = attachments
    .filter(({ current, file }) => current && isSubstantiveDocumentName(file.name ?? ''))
    .map(({ text }) => findTemplateAbstract(text))
    .find(Boolean);
  const contextText = [
    `Art: ${paper.paperType || 'unbekannt'}`,
    ...(abstract
      ? [`Kurzfassung der Verwaltung:\n${abstract.slice(0, MAXIMUM_ABSTRACT_CHARACTERS)}`]
      : []),
  ].join('\n');
  const heading = paper.name ?? '';
  return {
    sourceHash: createHash('sha256')
      .update(canonicalStringify({ heading, contextText, candidates }))
      .digest('hex'),
    heading,
    contextText,
    candidates,
    keysById,
  };
}

export interface PaperLocationJudgmentUpdateOptions {
  enabled?: boolean;
  apiKey?: string;
  promptVersion?: string;
  /** Oldest prompt version still publishable; see `isPublishablePromptVersion`. */
  minimumPromptVersion?: string;
  maximumItems?: number;
  concurrency?: number;
  /** Papers whose latest sitting is within this many days are judged first. */
  windowDays?: number;
  /**
   * The run's shared LLM budget (see `LlmRunBudget`). Papers in the window are
   * essential; archive papers run only on spare quota. Without one the step is
   * unlimited, which is what tests want.
   */
  budget?: LlmRunBudget;
  judge?: PaperLocationJudge;
  now?: () => Date;
}

interface JudgmentCandidate extends PrioritizedLlmWorkItem {
  source: PaperLocationSource;
  input: PaperLocationJudgmentInput;
}

/**
 * Judge the candidate places of papers and return every publishable judgment:
 * current input and a prompt version at or above the minimum. Scheduled exactly
 * like the summaries — papers on a recent agenda first, then the archive on spare
 * quota, newest first — and fail-open per paper: a provider failure leaves that
 * paper on title evidence until a later run succeeds.
 */
export async function updatePaperLocationJudgments(
  sources: PaperLocationSource[],
  options: PaperLocationJudgmentUpdateOptions = {},
): Promise<Map<string, PaperLocationJudgment>> {
  const { judgments, work } = preparePaperLocationJudgments(sources, options);
  await runLlmStepWork(work);
  return judgments;
}

/**
 * The step split for the run's two phases (see `LlmStepWork`): `judgments` holds
 * the publishable judgments now and is updated in place as `work` generates more.
 */
export function preparePaperLocationJudgments(
  sources: PaperLocationSource[],
  options: PaperLocationJudgmentUpdateOptions = {},
): { judgments: Map<string, PaperLocationJudgment>; work: LlmStepWork } {
  const promptVersion = options.promptVersion ?? config.locationJudgmentPromptVersion;
  const minimumPromptVersion =
    options.minimumPromptVersion ?? config.locationJudgmentMinimumPromptVersion;
  const maximumItems = options.maximumItems ?? config.locationJudgmentMaxItemsPerRun;
  const concurrency = options.concurrency ?? config.summaryConcurrency;
  const enabled = options.enabled ?? config.generateLlmSummaries;
  const apiKey = options.apiKey ?? config.llmApiKey;
  const now = options.now?.() ?? new Date();
  const windowDays = options.windowDays ?? config.summaryWindowDays;
  const windowStart = now.getTime() - windowDays * DAY_MS;

  const current = new Map<string, PaperLocationJudgment>();
  const inputs: Array<{ source: PaperLocationSource; input: PaperLocationJudgmentInput }> = [];
  for (const source of sources) {
    const input = buildPaperLocationJudgmentInput(source);
    if (!input) continue;
    inputs.push({ source, input });
    const cached = stores.paperLocationJudgments.getById(source.paper.id);
    if (
      cached?.sourceHash === input.sourceHash &&
      isPublishablePromptVersion(cached.promptVersion, promptVersion, minimumPromptVersion)
    )
      current.set(source.paper.id, cached);
  }

  if (!enabled) {
    logger.info(`Location judgments disabled; using ${current.size} current cached judgment(s).`);
    return { judgments: current, work: NO_LLM_WORK };
  }
  if (!apiKey && !options.judge) {
    logger.warn('Location judgments enabled but LLM_API_KEY is missing; skipping updates.');
    return { judgments: current, work: NO_LLM_WORK };
  }
  if (maximumItems === 0) {
    logger.info('LOCATION_JUDGMENT_MAX_ITEMS_PER_RUN is 0; skipping location judgments.');
    return { judgments: current, work: NO_LLM_WORK };
  }
  const candidates = selectJudgmentCandidates(inputs, current, promptVersion, windowStart).slice(
    0,
    maximumItems,
  );
  if (candidates.length === 0) {
    logger.info('No location judgments need updating.');
    return { judgments: current, work: NO_LLM_WORK };
  }

  const judge =
    options.judge ??
    new OpenCodePaperLocationJudge({
      apiKey,
      baseUrl: config.llmBaseUrl,
      model: config.llmModel,
      fallbackModel: config.llmFallbackModel,
      timeoutMs: config.summaryRequestTimeoutMs,
    });
  const essentialCount = candidates.filter(({ essential }) => essential).length;
  logger.info(
    `Judging places of up to ${candidates.length} paper(s) ` +
      `(${essentialCount} within ${windowDays} days, ` +
      `${candidates.length - essentialCount} archive backfill)...`,
  );
  let succeeded = 0;
  let failed = 0;
  let answeredByFallback = 0;
  const work = createLlmStepWork(candidates, {
    label: 'location judgment',
    concurrency,
    budget: options.budget,
    work: async ({ source, input }) => {
      try {
        const generated = await judge.judge({
          sessionId: `karlsruhe-locations-${recordBasename(source.paper.id)}`,
          heading: input.heading,
          contextText: input.contextText,
          candidates: input.candidates,
        });
        const judgment: PaperLocationJudgment = {
          id: source.paper.id,
          sourceHash: input.sourceHash,
          promptVersion,
          provider: judge.providerName,
          model: generated.model ?? judge.model,
          generatedAt: now.toISOString(),
          ...(generated.units
            ? { units: mapUnits(generated.units, (id) => [input.keysById.get(id)!]) }
            : {}),
          places: Object.fromEntries(
            Object.entries(generated.places).map(([id, role]) => [input.keysById.get(id)!, role]),
          ),
        };
        stores.paperLocationJudgments.add(judgment);
        current.set(source.paper.id, judgment);
        succeeded++;
        if (judgment.model !== judge.model) answeredByFallback++;
      } catch (error) {
        failed++;
        logger.warn(
          `Could not judge places of paper ${source.paper.id}; retrying next run.`,
          error,
        );
      }
    },
    report: () => {
      if (succeeded === 0 && failed > 0) {
        // The scheduled workflow greps for "attempt(s) failed this run"; keep the phrase.
        logger.error(
          `All ${failed} location judgment attempt(s) failed this run; no judgment was generated. ` +
            `Check the provider configuration (${judge.providerName}, ${judge.model}).`,
        );
      }
      logger.info(
        `Location judgments: ${succeeded} generated (${answeredByFallback} by fallback), ` +
          `${failed} failed, ${current.size} current.`,
      );
    },
  });
  return { judgments: current, work };
}

/** Papers that need a model call, most important first, by the shared policy (`compareLlmWorkPriority`). */
function selectJudgmentCandidates(
  inputs: Array<{ source: PaperLocationSource; input: PaperLocationJudgmentInput }>,
  publishable: ReadonlyMap<string, PaperLocationJudgment>,
  promptVersion: string,
  windowStart: number,
): JudgmentCandidate[] {
  const candidates: JudgmentCandidate[] = [];
  for (const { source, input } of inputs) {
    const cached = stores.paperLocationJudgments.getById(source.paper.id);
    const isPublished = publishable.has(source.paper.id);
    if (isPublished && cached?.promptVersion === promptVersion) continue;
    candidates.push({
      source,
      input,
      ...classifyLlmWork({
        latestSittingTime: latestSittingTimeOf(source.paper),
        windowStart,
        isPublished,
        hasStoredOutput: !!cached,
      }),
    });
  }
  return candidates.sort(
    (a, b) =>
      compareLlmWorkPriority(a, b) || a.source.paper.id.localeCompare(b.source.paper.id, 'en'),
  );
}

function latestSittingTimeOf(paper: Paper): number {
  const sittings = (paper.consultation ?? []).map(
    ({ meeting }) => meeting && stores.meetings.getById(meeting)?.start,
  );
  return (latestValidDate(...sittings) ?? latestValidDate(paper.date))?.getTime() ?? 0;
}
