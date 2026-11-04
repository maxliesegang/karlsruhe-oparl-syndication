import { createHash } from 'node:crypto';
import { config } from '../config.js';
import { canonicalStringify, recordBasename } from '../docs-files.js';
import { isSubstantiveDocumentName } from '../karlsruhe-districts.js';
import { logger } from '../logger.js';
import { ExtractedPaperLocation, isJudgeableLocation } from '../paper-locations.js';
import { stores } from '../store/index.js';
import { PaperLocationJudgment } from '../types/index.js';
import { OpenCodePaperLocationJudge } from './llm/opencode-paper-location-judge.js';
import { PaperLocationCandidateInput, PaperLocationJudge } from './llm/paper-location-judge.js';
import { findTemplateAbstract } from './paper-document-template.js';
import { PaperLocationSource } from './paper-location-index-service.js';

/** Same cutoff as the summaries: older papers publish title evidence only. */
const LOCATION_JUDGMENT_START = Date.UTC(2026, 0, 1);
/** Enough for the multi-site papers seen (19 sites in the playground removal list). */
const MAXIMUM_CANDIDATES = 30;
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
 * re-fetched paper with unchanged text and candidates is never judged twice.
 */
export function buildPaperLocationJudgmentInput(
  { paper, attachments, extraction }: PaperLocationSource,
  promptVersion: string,
): PaperLocationJudgmentInput | undefined {
  const locations = extraction.locations
    .filter(isJudgeableLocation)
    .sort(
      (a, b) =>
        Number(b.relevance === 'primary') - Number(a.relevance === 'primary') ||
        b.evidenceCount - a.evidenceCount ||
        a.key.localeCompare(b.key, 'en'),
    )
    .slice(0, MAXIMUM_CANDIDATES)
    // Stable ids across runs for an unchanged candidate set, independent of ranking ties.
    .sort((a, b) => a.key.localeCompare(b.key, 'en'));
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
      .update(canonicalStringify({ promptVersion, heading, contextText, candidates }))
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
  maximumItems?: number;
  concurrency?: number;
  judge?: PaperLocationJudge;
  now?: () => Date;
}

/**
 * Judge the candidate places of recent papers and return every judgment that
 * matches its current input. Fail-open per paper, like the summaries: a provider
 * failure leaves that paper on title evidence until a later run succeeds.
 */
export async function updatePaperLocationJudgments(
  sources: PaperLocationSource[],
  options: PaperLocationJudgmentUpdateOptions = {},
): Promise<Map<string, PaperLocationJudgment>> {
  const promptVersion = options.promptVersion ?? config.locationJudgmentPromptVersion;
  const maximumItems = options.maximumItems ?? config.locationJudgmentMaxItemsPerRun;
  const concurrency = options.concurrency ?? config.summaryConcurrency;
  const enabled = options.enabled ?? config.generateLlmSummaries;
  const apiKey = options.apiKey ?? config.llmApiKey;

  const current = new Map<string, PaperLocationJudgment>();
  const pending: Array<{ source: PaperLocationSource; input: PaperLocationJudgmentInput }> = [];
  for (const source of sources) {
    const input = buildPaperLocationJudgmentInput(source, promptVersion);
    if (!input) continue;
    const cached = stores.paperLocationJudgments.getById(source.paper.id);
    if (cached?.sourceHash === input.sourceHash && cached.promptVersion === promptVersion)
      current.set(source.paper.id, cached);
    else if (Date.parse(source.paper.date) >= LOCATION_JUDGMENT_START)
      pending.push({ source, input });
  }

  if (!enabled) {
    logger.info(`Location judgments disabled; using ${current.size} current cached judgment(s).`);
    return current;
  }
  if (!apiKey && !options.judge) {
    logger.warn('Location judgments enabled but LLM_API_KEY is missing; skipping updates.');
    return current;
  }
  const candidates = pending
    .sort(
      (a, b) =>
        b.source.paper.date.localeCompare(a.source.paper.date) ||
        a.source.paper.id.localeCompare(b.source.paper.id, 'en'),
    )
    .slice(0, maximumItems);
  if (candidates.length === 0) {
    logger.info('No location judgments need updating.');
    return current;
  }

  const judge =
    options.judge ??
    new OpenCodePaperLocationJudge({
      apiKey,
      baseUrl: config.llmBaseUrl,
      model: config.llmModel,
      fallbackModel: config.llmFallbackModel,
      timeoutMs: config.locationJudgmentRequestTimeoutMs,
    });
  logger.info(`Judging places of up to ${candidates.length} paper(s)...`);
  let succeeded = 0;
  let failed = 0;
  for (let offset = 0; offset < candidates.length; offset += concurrency) {
    await Promise.all(
      candidates.slice(offset, offset + concurrency).map(async ({ source, input }) => {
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
            generatedAt: (options.now?.() ?? new Date()).toISOString(),
            places: Object.fromEntries(
              Object.entries(generated.places).map(([id, role]) => [input.keysById.get(id)!, role]),
            ),
          };
          stores.paperLocationJudgments.add(judgment);
          current.set(source.paper.id, judgment);
          succeeded++;
        } catch (error) {
          failed++;
          logger.warn(
            `Could not judge places of paper ${source.paper.id}; retrying next run.`,
            error,
          );
        }
      }),
    );
  }
  if (succeeded === 0 && failed > 0) {
    // The scheduled workflow greps for "attempt(s) failed this run"; keep the phrase.
    logger.error(
      `All ${failed} location judgment attempt(s) failed this run; no judgment was generated. ` +
        `Check the provider configuration (${judge.providerName}, ${judge.model}).`,
    );
  }
  logger.info(
    `Location judgments: ${succeeded} generated, ${failed} failed, ${current.size} current.`,
  );
  return current;
}
