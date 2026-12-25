import { z } from 'zod';
import { buildJsonSchema, slugIdSchema } from './published-schema.js';

export const PAPER_VOTE_INDEX_FILE_NAME = 'paper-votes.json';
export const PAPER_VOTE_SCHEMA_FILE_NAME = 'schemas/paper-votes.schema.json';

/** Bump when the shape changes incompatibly, so a viewer can detect an index it does not understand. */
export const PAPER_VOTE_INDEX_VERSION = 1 as const;

const fileId = z.string().regex(/^\d+$/);
// Any well-formed id: a new group is an addition, not a change of shape.
const groupId = slugIdSchema;
const choice = z.enum(['ja', 'nein', 'enthaltung', 'keine']);
const count = z.int().positive().optional();
const counts = z
  .strictObject({ ja: count, nein: count, enthaltung: count, keine: count })
  .describe('Votes per choice. Choices nobody made are absent; "keine" means did not vote.');

export const paperVoteIndexSchema = z
  .object({
    version: z.literal(PAPER_VOTE_INDEX_VERSION),
    readerVersion: z
      .int()
      .positive()
      .describe('Version of the picture reader, not of this format.'),
    groups: z.record(groupId, z.string().min(1)).describe('Group id to display name.'),
    votes: z
      .record(
        fileId,
        z.object({
          total: counts.describe('Votes per choice, the mayor included.'),
          mayor: choice.describe('How the mayor voted.'),
          groups: z
            .record(groupId, counts)
            .optional()
            .describe('Votes per group without the mayor. Absent when a label was unreadable.'),
        }),
      )
      .describe('Keyed by the number at the end of the OParl file id, not by paper.'),
    unreadable: z
      .record(fileId, z.enum(['no-panel', 'no-printed-totals', 'totals-differ']))
      .describe('Files without a usable result, with the reason.'),
    missing: z
      .record(fileId, z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .optional()
      .describe('Files the city lists but does not serve, with the day this was last checked.'),
  })
  .meta({ title: 'Roll calls of the Karlsruhe city council' });

/**
 * Published as `docs/paper-votes.json`, and also the vote step's memory of what it
 * has already read.
 *
 * Keyed by file, not by paper: a paper can carry one roll call per point voted on,
 * told apart only by the file's name.
 *
 * The panel shows every member by name. The index deliberately holds counts only.
 */
export type PaperVoteIndex = z.infer<typeof paperVoteIndexSchema>;

export function buildPaperVoteSchema() {
  return buildJsonSchema(paperVoteIndexSchema);
}

/** Schema plus the rules JSON Schema cannot express. Throws; call before writing. */
export function assertPaperVoteIndex(index: PaperVoteIndex): void {
  paperVoteIndexSchema.parse(index);
  for (const id of Object.keys(index.missing ?? {})) {
    if (index.unreadable[id]) throw new Error(`Roll call ${id} is both missing and unreadable`);
  }
  for (const [id, vote] of Object.entries(index.votes)) {
    if (index.unreadable[id]) throw new Error(`Roll call ${id} is both read and unreadable`);
    if (index.missing?.[id]) throw new Error(`Roll call ${id} is both read and missing`);
    if (!vote.groups) continue;
    const unknown = Object.keys(vote.groups).find((group) => !index.groups[group]);
    if (unknown) throw new Error(`Roll call ${id} names the unknown group ${unknown}`);
    for (const option of choice.options) {
      const sum = Object.values(vote.groups).reduce(
        (total, group) => total + (group[option] ?? 0),
        vote.mayor === option ? 1 : 0,
      );
      if (sum !== (vote.total[option] ?? 0)) {
        throw new Error(`Roll call ${id}: groups and mayor do not add up for "${option}"`);
      }
    }
  }
}
