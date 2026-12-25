import { z } from 'zod';
import { buildJsonSchema, recordIdSchema } from './published-schema.js';

export const PAPER_SIMILARITY_INDEX_FILE_NAME = 'paper-similar.json';
export const PAPER_SIMILARITY_SCHEMA_FILE_NAME = 'schemas/paper-similar.schema.json';

/**
 * Bump when the shape changes incompatibly, so a viewer can detect an index it does
 * not understand. Better scoring or longer lists need no bump: the index is rebuilt in
 * full every run. Up to version 4 this number also counted scoring changes.
 */
export const PAPER_SIMILARITY_INDEX_VERSION = 4 as const;

const similarPapers = z
  .array(recordIdSchema)
  .min(1)
  .meta({ uniqueItems: true })
  .describe('Similar papers, strongest first. The length may change; take as many as you need.');

/**
 * Scores are deliberately not published. Every new paper shifts the idf of every term,
 * so a score would change in the fourth decimal on every run and the whole file would
 * churn in git even when no neighbour moved.
 */
export const paperSimilarityIndexSchema = z
  .object({
    version: z.literal(PAPER_SIMILARITY_INDEX_VERSION),
    papers: z
      .record(recordIdSchema, similarPapers)
      .describe(
        'Similar papers by paper; keys and values are basenames of papers/<id>.json. Selected ' +
          'automatically by text similarity, not confirmed links. A list may name a paper whose ' +
          'own list does not name it back. Papers linked in paper-relations.json are left out of ' +
          "each other's list. Papers without a recommendation are absent.",
      ),
  })
  .meta({ title: 'Similar Karlsruhe city council papers' });

/** Published as `docs/paper-similar.json`; the schema describes the fields. */
export type PaperSimilarityIndex = z.infer<typeof paperSimilarityIndexSchema>;

export function buildPaperSimilaritySchema() {
  return buildJsonSchema(paperSimilarityIndexSchema);
}

/** Schema plus the rules it cannot express at runtime. Throws; call before writing. */
export function assertPaperSimilarityIndex(value: unknown): asserts value is PaperSimilarityIndex {
  const index = paperSimilarityIndexSchema.parse(value);
  for (const [id, similarIds] of Object.entries(index.papers)) {
    if (similarIds.includes(id)) throw new Error(`Paper ${id} is listed as similar to itself`);
    if (new Set(similarIds).size !== similarIds.length) {
      throw new Error(`Paper ${id} lists a similar paper twice`);
    }
  }
}
