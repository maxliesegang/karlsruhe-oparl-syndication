import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { logger } from '../logger.js';
import {
  createMemoizedPaperSubmitterResolver,
  FactionId,
  listFactions,
  PaperSubmitterResolver,
} from '../paper-submitters.js';
import {
  assertPaperSubmitterIndex,
  buildPaperSubmitterSchema,
  PAPER_SUBMITTER_INDEX_FILE_NAME,
  PAPER_SUBMITTER_INDEX_VERSION,
  PAPER_SUBMITTER_SCHEMA_FILE_NAME,
  PaperSubmitterIndex,
} from '../paper-submitter-contract.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { stores } from '../store/index.js';
import { Paper } from '../types/index.js';

/**
 * Rebuilt in full every run rather than incrementally like the Stadtteil index.
 * Parsing only touches the letterhead of already in-memory text, so a full rebuild
 * of the whole archive costs well under a second — cheaper than maintaining the
 * staleness bookkeeping an incremental index would need.
 */
export function buildPaperSubmitterIndex(): PaperSubmitterIndex {
  const papers: Record<string, FactionId[]> = {};
  const archivedPapers = stores.papers.getAll();
  buildRecordFileNameIndex(
    'paper submitter index',
    archivedPapers.map((paper) => paper.id),
  );
  const resolveSubmitters = createMemoizedPaperSubmitterResolver(
    (fileId) => stores.fileContents.getById(fileId)?.extractedText,
  );

  for (const paper of archivedPapers) {
    const submitters = resolveSubmitters(paper);
    if (submitters.length === 0) continue;

    papers[recordBasename(paper.id)] = submitters;
  }

  // The full registry is published, not just the factions seen this run, so a
  // viewer's filter list stays stable even when a faction files nothing.
  const factions = Object.fromEntries(
    listFactions().map((faction) => [faction.id, faction.name]),
  ) as Record<FactionId, string>;

  return { version: PAPER_SUBMITTER_INDEX_VERSION, factions, papers };
}

/**
 * Written with `canonicalStringify` so an unchanged archive produces byte-identical
 * output and git dedupes the blob instead of committing a diff every run.
 */
export async function writePaperSubmitterIndex(index: PaperSubmitterIndex): Promise<void> {
  assertPaperSubmitterIndex(index);
  await atomicWriteFile(
    docsPath(PAPER_SUBMITTER_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperSubmitterSchema()),
  );
  await atomicWriteFile(docsPath(PAPER_SUBMITTER_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Published submitter index for ${Object.keys(index.papers).length} paper(s) ` +
      `to ${PAPER_SUBMITTER_INDEX_FILE_NAME}`,
  );
}

/** Feed-side lookup, so the published index and the feed cannot disagree. */
export function createPaperSubmitterResolver(
  index: PaperSubmitterIndex,
): PaperSubmitterResolver<Pick<Paper, 'id'>> {
  return (paper) => index.papers[recordBasename(paper.id)] ?? [];
}
