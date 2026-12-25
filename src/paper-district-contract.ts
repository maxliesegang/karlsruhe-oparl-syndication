import { z } from 'zod';
import type { KarlsruheDistrict } from './karlsruhe-districts.js';
import { buildJsonSchema, recordIdSchema } from './published-schema.js';

export const PAPER_DISTRICT_INDEX_FILE_NAME = 'paper-stadtteile.json';
export const PAPER_DISTRICT_SCHEMA_FILE_NAME = 'schemas/paper-stadtteile.schema.json';

/**
 * Bump when the shape changes incompatibly, so a viewer can detect an index it does not
 * understand. Until version 5 this number also counted classifier changes.
 */
export const PAPER_DISTRICT_INDEX_VERSION = 5 as const;

/**
 * Bump on any classifier rule or registry change. The index is incremental, so this is
 * what forces a full reclassification. Consumers need not check it.
 */
export const PAPER_DISTRICT_CLASSIFIER_VERSION = 5;

const districtNames = z.array(z.string().min(1)).min(1).meta({ uniqueItems: true });

export const paperDistrictIndexSchema = z
  .object({
    version: z.literal(PAPER_DISTRICT_INDEX_VERSION).describe('Version of this format.'),
    classifierVersion: z
      .int()
      .positive()
      .describe('Version of the detection rules. A change needs no new parser.'),
    locatedSource: z
      .object({ license: z.string().min(1), attribution: z.string().min(1) })
      .optional()
      .describe('Licence of the map data behind `located`. Show it wherever `located` is used.'),
    districts: districtNames.describe('Every known district, also those without a paper.'),
    papers: z
      .record(
        recordIdSchema,
        z
          .object({
            primary: districtNames.optional().describe('The paper is about these districts.'),
            mentioned: districtNames.optional().describe('Named in passing only.'),
            located: districtNames
              .optional()
              .describe(
                'An address or facility the paper affects lies in these districts. Independent ' +
                  'of the other two lists, so a district can occur here and there.',
              ),
          })
          .meta({ minProperties: 1 }),
      )
      .describe(
        'Detected districts by paper, keyed by the basename of papers/<id>.json. ' +
          'Papers without a detected district are absent.',
      ),
  })
  .meta({ title: 'Districts named in Karlsruhe city council papers' });

/**
 * Districts detected for one paper, split by how strong the evidence is.
 * Keys are omitted when empty, and a paper with none is left out of the index
 * entirely.
 */
export interface PaperDistrictEntry {
  /** The paper is about these; drives the district feeds and Atom categories. */
  primary?: KarlsruheDistrict[];
  /** Named in passing only. Published so a viewer can offer a wider search. */
  mentioned?: KarlsruheDistrict[];
  /**
   * Where the affected addresses and facilities of `paper-orte.json` lie. Evidence from
   * the map, not from the text, and not used by the feeds.
   */
  located?: KarlsruheDistrict[];
}

/**
 * Published as `docs/paper-stadtteile.json`.
 *
 * Keyed by the paper's record basename — the same `<recordId>` as
 * `docs/papers/<recordId>.json` — so a viewer looks a paper up by the filename it
 * already reads. Version 1 keyed on `paper.reference`, which is **not unique**
 * (`2019/1012` belongs to both `papers/ag/394` and `papers/vo/38195`), so one of
 * every colliding pair silently overwrote the other. Reference keying also needed a
 * second `paper-stadtteile-meta.json` file to track which reference a paper last
 * had; a basename never changes, so that file is gone.
 */
export interface PaperDistrictIndex extends z.infer<typeof paperDistrictIndexSchema> {
  /**
   * The full district registry, not just the ones seen this run, so a viewer's
   * filter list stays stable when a district has no current papers.
   */
  districts: KarlsruheDistrict[];
  papers: Record<string, PaperDistrictEntry>;
}

export function buildPaperDistrictSchema() {
  return buildJsonSchema(paperDistrictIndexSchema);
}

/** Schema plus the rules it cannot express at runtime. Throws; call before writing. */
export function assertPaperDistrictIndex(index: PaperDistrictIndex): void {
  paperDistrictIndexSchema.parse(index);
  const known = new Set<string>(index.districts);
  if (known.size !== index.districts.length) throw new Error('A district is registered twice');
  for (const [id, { primary = [], mentioned = [], located = [] }] of Object.entries(index.papers)) {
    const names = [...primary, ...mentioned];
    if (names.length + located.length === 0)
      throw new Error(`Paper ${id} has an entry without a district`);
    if (new Set(names).size !== names.length) throw new Error(`Paper ${id} names a district twice`);
    if (new Set(located).size !== located.length) {
      throw new Error(`Paper ${id} is located in a district twice`);
    }
    if (located.length > 0 && !index.locatedSource) {
      throw new Error(`Paper ${id} is located without a licence for the map data`);
    }
    const unknown = [...names, ...located].find((name) => !known.has(name));
    if (unknown) {
      throw new Error(
        `Paper ${id} names the unknown district ${unknown}; ` +
          'after a registry change, bump PAPER_DISTRICT_CLASSIFIER_VERSION',
      );
    }
  }
}
