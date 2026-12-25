import { z } from 'zod';
import type { FactionId } from './paper-submitters.js';
import { buildJsonSchema, recordIdSchema, slugIdSchema } from './published-schema.js';

export const PAPER_SUBMITTER_INDEX_FILE_NAME = 'paper-submitters.json';
export const PAPER_SUBMITTER_SCHEMA_FILE_NAME = 'schemas/paper-submitters.schema.json';

/**
 * Bump when the shape changes incompatibly, so a consuming viewer can detect an index
 * it does not understand instead of silently reading missing fields.
 */
export const PAPER_SUBMITTER_INDEX_VERSION = 3 as const;

export const paperSubmitterIndexSchema = z
  .object({
    version: z.literal(PAPER_SUBMITTER_INDEX_VERSION),
    factions: z
      .record(slugIdSchema, z.string().min(1))
      .describe('Every known faction, stable id to display name, also those without a paper.'),
    papers: z
      .record(recordIdSchema, z.array(slugIdSchema).min(1).meta({ uniqueItems: true }))
      .describe(
        'Submitting factions by paper, keyed by the basename of papers/<id>.json. ' +
          'Papers without a detected submitter are absent.',
      ),
  })
  .meta({ title: 'Submitting factions of Karlsruhe city council papers' });

/**
 * Published as `docs/paper-submitters.json`.
 *
 * Keyed by the paper's record basename — the same `<recordId>` used for
 * `docs/papers/<recordId>.json` — so a viewer that already reads those files can
 * look a paper up directly by filename. The key is guaranteed to exist and to be
 * unique (`recordBasename` rejects collisions).
 *
 * The value is the bare faction-id array. Version 2 also carried the paper's `id`
 * URL and `reference` for consumers joining on those, which was dropped: both are
 * already in `docs/papers/<recordId>.json`, which a viewer must read anyway for the
 * title and date, so duplicating them here only created a second copy that can go
 * stale (a paper's `reference` does change — `paper-district-index-service` handles it).
 * It also cut the published file from ~810 KB to ~185 KB.
 *
 * Do not key this on `paper.reference`: references are **not unique**. In the current
 * archive `2019/1012` belongs to both `papers/ag/394` and `papers/vo/38195`, so a
 * reference-keyed entry silently overwrites the other paper's attribution.
 *
 * Papers with no detected submitter are omitted rather than stored as an empty
 * array: absent and "none found" are the same statement here, and omitting them
 * keeps the file to the ~4.3k papers that carry an attribution.
 */
export interface PaperSubmitterIndex extends z.infer<typeof paperSubmitterIndexSchema> {
  /**
   * Faction id to display name. The API models no faction entity, so these ids are
   * ours; publishing the registry lets a viewer join on the stable id and render
   * the name from one place instead of hard-coding either.
   */
  factions: Record<FactionId, string>;
  papers: Record<string, FactionId[]>;
}

export function buildPaperSubmitterSchema() {
  return buildJsonSchema(paperSubmitterIndexSchema);
}

/** Schema plus the rules it cannot express at runtime. Throws; call before writing. */
export function assertPaperSubmitterIndex(index: PaperSubmitterIndex): void {
  paperSubmitterIndexSchema.parse(index);
  for (const [id, submitters] of Object.entries(index.papers)) {
    if (new Set(submitters).size !== submitters.length) {
      throw new Error(`Paper ${id} names a faction twice`);
    }
    const unknown = submitters.find((faction) => !Object.hasOwn(index.factions, faction));
    if (unknown) throw new Error(`Paper ${id} names the unknown faction ${unknown}`);
  }
}
