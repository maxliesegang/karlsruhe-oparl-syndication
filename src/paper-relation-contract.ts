import { z } from 'zod';
import { INVERSE_RELATION_KIND, PAPER_RELATION_KINDS } from './paper-relations.js';
import { buildJsonSchema, recordIdSchema } from './published-schema.js';

export const PAPER_RELATION_INDEX_FILE_NAME = 'paper-relations.json';
export const PAPER_RELATION_SCHEMA_FILE_NAME = 'schemas/paper-relations.schema.json';

/**
 * Bump when the shape or the meaning of a kind changes incompatibly, so a viewer can
 * detect an index it does not understand. Better matching rules need no bump: the
 * index is rebuilt in full every run.
 */
export const PAPER_RELATION_INDEX_VERSION = 1 as const;

const kinds = z
  .array(z.enum(PAPER_RELATION_KINDS))
  .min(1)
  .meta({ uniqueItems: true })
  .describe(
    'Why the two papers are linked. "superordinated" and "subordinated" say what the related ' +
      'paper is to this one, as OParl states it; "cites" and "cited-by" say what this paper does: ' +
      'it cites the related paper, or is cited by it. "reference-family" means a shared base ' +
      'reference number. "same-title" is a heuristic hint, not a confirmed common proceeding.',
  );

export const paperRelationIndexSchema = z
  .object({
    version: z.literal(PAPER_RELATION_INDEX_VERSION),
    papers: z
      .record(recordIdSchema, z.record(recordIdSchema, kinds).meta({ minProperties: 1 }))
      .describe(
        'Related papers by paper, both keyed by the basename of papers/<id>.json. Every link is ' +
          'listed from both sides. Papers without a relation are absent.',
      ),
  })
  .meta({ title: 'Relations between Karlsruhe city council papers' });

/** Published as `docs/paper-relations.json`; the schema describes the fields. */
export type PaperRelationIndex = z.infer<typeof paperRelationIndexSchema>;

export function buildPaperRelationSchema() {
  return buildJsonSchema(paperRelationIndexSchema);
}

/** Schema plus the rules it cannot express at runtime. Throws; call before writing. */
export function assertPaperRelationIndex(index: PaperRelationIndex): void {
  paperRelationIndexSchema.parse(index);
  for (const [id, related] of Object.entries(index.papers)) {
    const relatedIds = Object.keys(related);
    if (relatedIds.length === 0) throw new Error(`Paper ${id} has an empty relation list`);
    for (const relatedId of relatedIds) {
      const link = `Relation ${id} -> ${relatedId}`;
      const reasons = related[relatedId];
      const inverse = index.papers[relatedId]?.[id] ?? [];
      if (id === relatedId) throw new Error(`${link} points at itself`);
      if (new Set(reasons).size !== reasons.length) throw new Error(`${link} repeats a reason`);
      if (!reasons.every((kind) => inverse.includes(INVERSE_RELATION_KIND[kind]))) {
        throw new Error(`${link} is missing its inverse`);
      }
    }
  }
}
