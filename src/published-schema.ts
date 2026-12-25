import { z } from 'zod';

/** Building blocks shared by the formats published under `docs/`. */

/** Basename of a per-record file, as in `papers/<recordId>.json`. */
export const recordIdSchema = z.string().regex(/^[A-Za-z0-9._-]+$/);

/** An id of our own, such as a faction's: lower-case words joined by hyphens. */
export const slugIdSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** The JSON Schema published for consumers. Unknown fields stay allowed unless a schema is strict. */
export function buildJsonSchema(schema: z.ZodType) {
  return z.toJSONSchema(schema, { target: 'draft-2020-12', io: 'input' });
}
