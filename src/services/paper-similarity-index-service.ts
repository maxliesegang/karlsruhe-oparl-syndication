import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { logger } from '../logger.js';
import { buildPaperSimilarityText, findSimilarPapers, SimilarPaper } from '../paper-similarity.js';
import { stores } from '../store/index.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { createPaperSimilarityPolicy } from '../paper-similarity-policy.js';
import { PaperRelationIndex } from '../paper-relation-contract.js';
import {
  assertPaperSimilarityIndex,
  buildPaperSimilaritySchema,
  PAPER_SIMILARITY_INDEX_FILE_NAME,
  PAPER_SIMILARITY_INDEX_VERSION,
  PAPER_SIMILARITY_SCHEMA_FILE_NAME,
  PaperSimilarityIndex,
} from '../paper-similarity-contract.js';

/**
 * Counts scoring and selection changes, so `npm run compare:similarity` can say what it
 * compared. Not published; the format has its own version.
 */
export const PAPER_SIMILARITY_SCORING_VERSION = 4;

/**
 * Five since scoring version 4 (2026-11-04). Ranks 4–5 are less precise than 1–3 on the
 * development sample (22/26 useful vs 47/48), and no score floor separates their
 * misses, so the same guards apply to every slot. See similarity-top-five-review.md.
 */
export const PAPER_SIMILARITY_MAXIMUM_NEIGHBOR_COUNT = 5;

/**
 * Conservative floor, combined with title evidence, routine-paper exclusions
 * and family diversity. A high cosine alone is not a relevance decision.
 */
export const PAPER_SIMILARITY_MINIMUM_SCORE = 0.1;

/**
 * Nearest neighbours of every archived paper, with scores, keyed by record basename.
 * Exported for the review script, which needs the scores the index drops.
 */
export function findSimilarArchivedPapers(
  relationIndex: PaperRelationIndex,
  minimumScore = PAPER_SIMILARITY_MINIMUM_SCORE,
): Map<string, SimilarPaper[]> {
  const archived = stores.papers.getAll();
  buildRecordFileNameIndex(
    'paper similarity index',
    archived.map((paper) => paper.id),
  );
  const resolveText = (file: { id: string }) => stores.fileContents.getById(file.id)?.extractedText;
  const policy = createPaperSimilarityPolicy(archived, resolveText, relationIndex.papers);
  const documents = archived.map((paper) => ({
    id: recordBasename(paper.id),
    text: buildPaperSimilarityText(
      paper,
      (file) => stores.fileContents.getById(file.id)?.extractedText,
    ),
  }));

  return findSimilarPapers(documents, {
    maximumNeighborCount: PAPER_SIMILARITY_MAXIMUM_NEIGHBOR_COUNT,
    minimumScore,
    isExcluded: policy.isExcluded,
    familyOf: policy.familyOf,
  });
}

/**
 * Rebuilt in full every run. Any new paper changes the idf of the terms it contains
 * and can enter an older paper's list, so there is no sound incremental build.
 */
export function buildPaperSimilarityIndex(relationIndex: PaperRelationIndex): PaperSimilarityIndex {
  const papers: PaperSimilarityIndex['papers'] = {};
  for (const [id, similar] of findSimilarArchivedPapers(relationIndex)) {
    papers[id] = similar.map((paper) => paper.id);
  }
  return { version: PAPER_SIMILARITY_INDEX_VERSION, papers };
}

/** Canonical, so an unchanged archive produces byte-identical output. */
export async function writePaperSimilarityIndex(index: PaperSimilarityIndex): Promise<void> {
  assertPaperSimilarityIndex(index);
  await atomicWriteFile(
    docsPath(PAPER_SIMILARITY_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperSimilaritySchema()),
  );
  await atomicWriteFile(docsPath(PAPER_SIMILARITY_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Published similar papers for ${Object.keys(index.papers).length} paper(s) ` +
      `to ${PAPER_SIMILARITY_INDEX_FILE_NAME}`,
  );
}
