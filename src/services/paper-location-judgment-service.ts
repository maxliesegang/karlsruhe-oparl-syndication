import { classifyPaper, PaperRelevance } from './llm/relevance.js';
import { runLlmStepWork } from './llm/work-planner.js';
import { Tier } from './llm/priority.js';
import { mapUnits } from '../locations/spatial.js';
import { createHash } from 'node:crypto';
import { config } from '../config.js';
import { latestValidDate } from '../dates.js';
import { canonicalStringify, recordBasename } from '../docs-files.js';
import { isSubstantiveDocumentName } from '../karlsruhe-districts.js';
import { createJob, Job, LlmStepWork, NO_LLM_WORK, WorkOptions } from './llm/work-queue.js';
import { logger } from '../logger.js';
import { selectLocationCandidates } from '../locations/selection.js';
import { ExtractedPaperLocation } from '../paper-locations.js';
import { isPublishablePromptVersion } from '../prompt-versions.js';
import { stores } from '../store/index.js';
import { Paper, PaperLocationJudgment } from '../types/index.js';
import { createTaskClient } from './llm/client.js';
import { LlmTaskMetrics } from './llm/metrics.js';
import {
  JsonPaperLocationJudge,
  PaperLocationCandidateInput,
  PaperLocationJudge,
} from './llm/tasks/paper-location-judge.js';
import { findTemplateAbstract } from './paper-document-template.js';
import { PaperLocationSource } from './paper-location-index-service.js';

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

export interface PaperLocationJudgmentUpdateOptions extends WorkOptions {
  enabled?: boolean;
  apiKey?: string;
  promptVersion?: string;
  /** Oldest prompt version still publishable; see `isPublishablePromptVersion`. */
  minimumPromptVersion?: string;
  maximumItems?: number;
  relevance?: ReadonlyMap<string, PaperRelevance>;
  metrics?: LlmTaskMetrics;
  judge?: PaperLocationJudge;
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
  await runLlmStepWork(work, options);
  return judgments;
}

/** Publishable results are updated in place as the planner executes jobs. */
export function preparePaperLocationJudgments(
  sources: PaperLocationSource[],
  options: PaperLocationJudgmentUpdateOptions = {},
): { judgments: Map<string, PaperLocationJudgment>; work: LlmStepWork } {
  const promptVersion = options.promptVersion ?? config.locationJudgmentPromptVersion;
  const minimumPromptVersion =
    options.minimumPromptVersion ?? config.locationJudgmentMinimumPromptVersion;
  const enabled = options.enabled ?? config.generateLlmSummaries;
  const apiKey = options.apiKey ?? config.llmApiKey;
  const now = options.now?.() ?? new Date();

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

  logger.info(
    `location-judgment coverage: ${current.size} publishable, ${inputs.length} eligible of ${sources.length} papers.`,
  );
  if (!enabled) {
    logger.info(`Location judgments disabled; using ${current.size} current cached judgment(s).`);
    return { judgments: current, work: NO_LLM_WORK };
  }
  if (!apiKey && !options.judge) {
    logger.warn('Location judgments enabled but LLM_API_KEY is missing; skipping updates.');
    return { judgments: current, work: NO_LLM_WORK };
  }
  const metrics = options.metrics ?? new LlmTaskMetrics();
  let answeredByFallback = 0;
  const clientFor = (tier: Tier) =>
    options.judge ??
    new JsonPaperLocationJudge(createTaskClient('location-judgment', apiKey, options, tier));
  const jobs: Job[] = [];
  for (const { source, input } of inputs) {
    const paper = source.paper;
    const cached = stores.paperLocationJudgments.getById(paper.id);
    const published = current.has(paper.id);
    if (published && cached?.promptVersion === promptVersion && !options.regenerate) continue;
    const rank = classifyPaper(
      paper,
      latestSittingTimeOf(paper),
      now,
      published,
      !!cached,
      options.relevance,
    );
    const job = createJob(
      {
        ...rank,
        metrics,
        task: 'location-judgment',
        run: async () => {
          const judge = clientFor(rank.tier);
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

          if (judgment.model !== judge.model) answeredByFallback++;
        },
      },
      input.sourceHash,
      promptVersion,
      options,
    );
    if (job) jobs.push(job);
  }
  const work = {
    jobs,
    report: () => {
      const { succeeded, failed } = metrics;
      metrics.reportOutage('location judgment');
      logger.info(
        `Location judgments: ${succeeded} generated (${answeredByFallback} by fallback), ` +
          `${failed} failed, ${current.size} current.`,
      );
    },
  };
  return { judgments: current, work };
}

function latestSittingTimeOf(paper: Paper): number {
  const sittings = (paper.consultation ?? []).map(
    ({ meeting }) => meeting && stores.meetings.getById(meeting)?.start,
  );
  return (latestValidDate(...sittings) ?? latestValidDate(paper.date))?.getTime() ?? 0;
}
