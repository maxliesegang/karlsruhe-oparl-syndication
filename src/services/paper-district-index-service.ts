import fs from 'fs/promises';

import { stores } from '../store/index.js';
import { Paper } from '../types/index.js';
import {
  classifyPaperSources,
  DistrictClassification,
  findDistrictsForAuthority,
  KarlsruheDistrict,
  listDistricts,
} from '../karlsruhe-districts.js';
import {
  atomicWriteFile,
  canonicalStringify,
  docsPath,
  readJsonFromDocs,
  recordBasename,
} from '../docs-files.js';
import {
  assertPaperDistrictIndex,
  buildPaperDistrictSchema,
  PAPER_DISTRICT_CLASSIFIER_VERSION,
  PAPER_DISTRICT_INDEX_FILE_NAME,
  PAPER_DISTRICT_INDEX_VERSION,
  PAPER_DISTRICT_SCHEMA_FILE_NAME,
  PaperDistrictEntry,
  PaperDistrictIndex,
} from '../paper-district-contract.js';
import {
  assertDistrictBoundaries,
  DISTRICT_BOUNDARY_FILE_NAME,
  DistrictBoundaries,
} from '../district-boundary-contract.js';
import { createDistrictLocator } from '../district-locator.js';
import type { PaperLocationArtifacts } from '../locations/contract.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { logger } from '../logger.js';

/** Superseded by basename keying; removed on the first run after the cutover. */
const LEGACY_REFERENCE_INDEX_FILE_NAME = 'paper-stadtteile-meta.json';

/**
 * Updates Stadtteil matches for papers whose record or attachment text changed,
 * and rebuilds in full when the stored index predates the current shape or rules.
 */
export async function updatePaperDistrictIndex(): Promise<PaperDistrictIndex> {
  logger.info('Analyzing papers for Stadtteil mentions...');

  const { papers, requiresFullRebuild } = await loadIndexState();
  const archivedPapers = stores.papers.getAll();
  // Rejects two papers whose ids sanitize to one filename before either can
  // overwrite the other's districts, matching the per-record stores' guarantee.
  buildRecordFileNameIndex(
    'paper district index',
    archivedPapers.map((paper) => paper.id),
  );

  const papersToAnalyze = requiresFullRebuild
    ? archivedPapers
    : resolveAffectedPapers(collectAffectedPaperIds());
  // A basename is derived from the paper's id and never changes, so anything keyed
  // to a paper the archive no longer holds is stale by definition.
  let changed = removeStaleEntries(papers, archivedPapers);

  let primaryCount = 0;
  for (const paper of papersToAnalyze) {
    const classification = classifyPaper(paper);
    if (classification.primary.length > 0) primaryCount++;
    if (applyClassification(papers, paper, classification)) changed = true;
  }

  const index: PaperDistrictIndex = {
    version: PAPER_DISTRICT_INDEX_VERSION,
    classifierVersion: PAPER_DISTRICT_CLASSIFIER_VERSION,
    districts: listDistricts(),
    papers,
  };

  if (papersToAnalyze.length === 0 && !changed && !requiresFullRebuild) {
    logger.info('No affected papers found. Keeping existing Stadtteil index.');
    return index;
  }

  logger.info(
    `Analyzed ${papersToAnalyze.length} paper(s) for Stadtteile; ` +
      `${primaryCount} with a primary district. Index holds ${Object.keys(papers).length} paper(s).`,
  );
  await writePaperDistrictIndex(index);
  return index;
}

/** Refreshed only by `npm run districts:boundaries`; a run without the file is broken. */
export async function readDistrictBoundaries(): Promise<DistrictBoundaries> {
  const boundaries = await readJsonFromDocs<DistrictBoundaries>(DISTRICT_BOUNDARY_FILE_NAME);
  if (!boundaries) throw new Error(`${DISTRICT_BOUNDARY_FILE_NAME} is missing`);
  assertDistrictBoundaries(boundaries);
  return boundaries;
}

/**
 * Adds the Stadtteile in which a paper's published addresses and facilities lie. Takes
 * the location artifacts of the same run, so both files agree. Streets are left out
 * because they can cross several Stadtteile, and so are areas known only by one
 * representative point (`Alter Flugplatz`). Rebuilt in full; `index` is not modified.
 */
export function addLocatedDistricts(
  index: PaperDistrictIndex,
  { index: locations, geometry }: PaperLocationArtifacts,
  boundaries: DistrictBoundaries,
): PaperDistrictIndex {
  const locate = createDistrictLocator(boundaries);
  const districtByPlace = new Map<string, KarlsruheDistrict>();
  for (const { id, properties, geometry: shape } of geometry.features) {
    if (shape.type !== 'Point' || !['address', 'site'].includes(properties.precision)) continue;
    const district = locate(shape.coordinates);
    if (district) districtByPlace.set(id, district);
  }

  const papers = { ...index.papers };
  for (const [id, entries] of Object.entries(locations.papers)) {
    const found = new Set(entries.map(({ place }) => districtByPlace.get(place)));
    // Registry order, like the other lists.
    const located = index.districts.filter((district) => found.has(district));
    if (located.length > 0) papers[id] = { ...papers[id], located };
  }
  return {
    ...index,
    locatedSource: { license: boundaries.license, attribution: boundaries.attribution },
    papers,
  };
}

/**
 * Written with `canonicalStringify` so an unchanged archive produces byte-identical
 * output. The previous plain `JSON.stringify` preserved insertion order, which made
 * the file's key order depend on the order papers happened to be analyzed in.
 */
export async function writePaperDistrictIndex(index: PaperDistrictIndex): Promise<void> {
  assertPaperDistrictIndex(index);
  await atomicWriteFile(
    docsPath(PAPER_DISTRICT_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperDistrictSchema()),
  );
  await atomicWriteFile(docsPath(PAPER_DISTRICT_INDEX_FILE_NAME), canonicalStringify(index));
  await removeLegacyReferenceIndex();
}

/** Feed-side lookup, so the published index and the feed cannot disagree. */
export function createPaperDistrictResolver(
  index: PaperDistrictIndex,
): (paper: Pick<Paper, 'id'>) => KarlsruheDistrict[] {
  return (paper) => index.papers[recordBasename(paper.id)]?.primary ?? [];
}

async function loadIndexState(): Promise<{
  papers: Record<string, PaperDistrictEntry>;
  requiresFullRebuild: boolean;
}> {
  const stored = await readJsonFromDocs<Partial<PaperDistrictIndex>>(
    PAPER_DISTRICT_INDEX_FILE_NAME,
  );

  if (
    stored?.version !== PAPER_DISTRICT_INDEX_VERSION ||
    stored.classifierVersion !== PAPER_DISTRICT_CLASSIFIER_VERSION ||
    !stored.papers
  ) {
    logger.info('Stadtteil index missing or outdated. Rebuilding all paper matches.');
    return { papers: {}, requiresFullRebuild: true };
  }

  // `located` belongs to the location step, which rebuilds it from scratch every run.
  const papers: Record<string, PaperDistrictEntry> = {};
  for (const [id, { primary, mentioned }] of Object.entries(stored.papers)) {
    if (primary || mentioned) {
      papers[id] = { ...(primary && { primary }), ...(mentioned && { mentioned }) };
    }
  }
  return { papers, requiresFullRebuild: false };
}

/**
 * Everything searchable about a paper: its title, the extracted text of each
 * attachment kept separate so a match's offset stays meaningful, and the districts
 * its consulting committees speak for.
 *
 * Only `auxiliaryFile` is traversed — this endpoint never populates `mainFile`.
 * Text comes from what `FileContentStore` already hydrated in memory; nothing here
 * downloads or re-extracts a PDF.
 */
function classifyPaper(paper: Paper): DistrictClassification {
  const attachments: Array<{ name: string; text: string }> = [];
  for (const file of paper.auxiliaryFile ?? []) {
    const extractedText = stores.fileContents.getById(file.id)?.extractedText;
    if (!extractedText) continue;
    attachments.push({ name: file.name ?? '', text: extractedText });
  }
  return classifyPaperSources({
    title: paper.name,
    attachments,
    structural: findConsultingDistricts(paper),
  });
}

/**
 * Districts asserted by the record itself: `Ortschaftsrat Durlach` consulting a
 * paper is direct evidence, and it covers 3.1k of the archive's papers without
 * reading a single character of PDF text. The consultation list is already on the
 * paper record, so this needs no extra traversal.
 */
function findConsultingDistricts(paper: Paper): KarlsruheDistrict[] {
  const districts = new Set<KarlsruheDistrict>();
  for (const consultation of paper.consultation ?? []) {
    for (const organizationId of consultation.organization ?? []) {
      const organization = stores.organizations.getById(organizationId);
      if (!organization?.name) continue;
      for (const district of findDistrictsForAuthority(organization.name)) districts.add(district);
    }
  }
  return [...districts];
}

function applyClassification(
  papers: Record<string, PaperDistrictEntry>,
  paper: Paper,
  classification: DistrictClassification,
): boolean {
  const key = recordBasename(paper.id);
  const entry: PaperDistrictEntry = {};
  if (classification.primary.length > 0) entry.primary = classification.primary;
  if (classification.mentioned.length > 0) entry.mentioned = classification.mentioned;

  const previous = papers[key];
  if (Object.keys(entry).length === 0) {
    if (!previous) return false;
    delete papers[key];
    return true;
  }

  papers[key] = entry;
  return !previous || canonicalStringify(previous) !== canonicalStringify(entry);
}

function resolveAffectedPapers(affectedPaperIds: Set<string>): Paper[] {
  const papers: Paper[] = [];
  for (const paperId of affectedPaperIds) {
    const paper = stores.papers.getById(paperId);
    if (paper) papers.push(paper);
  }
  return papers;
}

function collectAffectedPaperIds(): Set<string> {
  const affectedPaperIds = new Set(stores.papers.drainUpdatedPaperIds());
  const changedFileIds = stores.fileContents.drainChangedFileIds();

  for (const paperId of stores.papers.getPaperIdsByFileIds(changedFileIds)) {
    affectedPaperIds.add(paperId);
  }

  return affectedPaperIds;
}

function removeStaleEntries(
  papers: Record<string, PaperDistrictEntry>,
  archivedPapers: readonly Paper[],
): boolean {
  const current = new Set(archivedPapers.map((paper) => recordBasename(paper.id)));
  let removedAny = false;
  for (const key of Object.keys(papers)) {
    if (current.has(key)) continue;
    delete papers[key];
    removedAny = true;
  }
  return removedAny;
}

async function removeLegacyReferenceIndex(): Promise<void> {
  try {
    await fs.unlink(docsPath(LEGACY_REFERENCE_INDEX_FILE_NAME));
    logger.info(`Removed superseded ${LEGACY_REFERENCE_INDEX_FILE_NAME}`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}
