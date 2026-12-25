import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { logger } from '../logger.js';
import {
  assertPaperRelationIndex,
  buildPaperRelationSchema,
  PAPER_RELATION_INDEX_FILE_NAME,
  PAPER_RELATION_INDEX_VERSION,
  PAPER_RELATION_SCHEMA_FILE_NAME,
  PaperRelationIndex,
} from '../paper-relation-contract.js';
import { buildPaperRelations } from '../paper-relations.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { stores } from '../store/index.js';

/**
 * Rebuilt in full every run, like the submitter index: the citation scan runs over
 * text the file-content store already holds in memory and costs about a second on
 * the whole archive, cheaper than invalidation bookkeeping for an incremental build.
 */
export function buildPaperRelationIndex(): PaperRelationIndex {
  const archivedPapers = stores.papers.getAll();
  buildRecordFileNameIndex(
    'paper relation index',
    archivedPapers.map((paper) => paper.id),
  );
  const relations = buildPaperRelations(
    archivedPapers,
    (file) => stores.fileContents.getById(file.id)?.extractedText,
  );

  const papers: PaperRelationIndex['papers'] = {};
  for (const [paperId, related] of relations) {
    papers[recordBasename(paperId)] = Object.fromEntries(
      [...related].map(([relatedId, kinds]) => [recordBasename(relatedId), kinds]),
    );
  }

  return { version: PAPER_RELATION_INDEX_VERSION, papers };
}

/** Canonical, so an unchanged archive produces byte-identical output. */
export async function writePaperRelationIndex(index: PaperRelationIndex): Promise<void> {
  assertPaperRelationIndex(index);
  await atomicWriteFile(
    docsPath(PAPER_RELATION_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperRelationSchema()),
  );
  await atomicWriteFile(docsPath(PAPER_RELATION_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Published relations for ${Object.keys(index.papers).length} paper(s) ` +
      `to ${PAPER_RELATION_INDEX_FILE_NAME}`,
  );
}
