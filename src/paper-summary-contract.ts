import { z } from 'zod';
import { buildJsonSchema } from './published-schema.js';

export const PAPER_SUMMARY_SCHEMA_FILE_NAME = 'schemas/paper-summary.schema.json';

const oparlId = z.string().regex(/^https?:\/\/\S+$/);
const text = z.string().regex(/\S/);

const keyPointSource = z
  .object({
    file: oparlId.describe("OParl File id of the attachment, as in the paper's auxiliaryFile."),
    page: z
      .int()
      .positive()
      .optional()
      .describe('1-based PDF page. Absent when the extracted text has no page markers.'),
    quote: text.describe('The passage as it reads in the attachment, whitespace collapsed.'),
  })
  .describe(
    'The passage a key point rests on, found by searching the attachments for a quote the model ' +
      'gave. It shows where the point comes from, not that the passage proves all of it.',
  );

/**
 * One record of `docs/summaries/papers/`. The records carry no format version: adding
 * one would rewrite every file. Only add optional fields; an incompatible change needs
 * a new directory.
 */
export const paperSummarySchema = z
  .object({
    id: oparlId.describe('OParl id of the paper; the file name is its last path segment.'),
    summary: text.describe('What the paper proposes, in German. Never states an outcome.'),
    keyPoints: z
      .array(text)
      .describe('Details that go beyond the summary. Empty when the paper has none.'),
    keyPointSources: z
      .array(keyPointSource.nullable())
      .min(1)
      .optional()
      .describe(
        'One entry per key point, in the same order; null where no passage was found. Absent on ' +
          'summaries written before paper-de-v9 and when no passage was found at all.',
      ),
    provider: text.describe('Service that ran the model.'),
    model: text.describe('Model that wrote this summary.'),
    promptVersion: text.describe('Version of the instructions given to the model.'),
    sourceHash: z
      .string()
      .regex(/^sha256:[0-9a-f]{64}$/)
      .describe('Hash of the text and metadata the model was given.'),
    generatedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
      .describe('Start of the run that wrote this summary, in UTC.'),
  })
  .meta({
    title: 'Generated summary of a Karlsruhe city council paper',
    description:
      'Written by a language model and not checked by a person; label it as such and link the ' +
      'original documents. A summary stays here when its paper changes, until it is regenerated, ' +
      'so it can describe an earlier state.',
  });

/** Published as `docs/summaries/papers/<recordId>.json`; the schema describes the fields. */
export type PaperSummary = z.infer<typeof paperSummarySchema>;
export type PaperSummaryKeyPointSource = z.infer<typeof keyPointSource>;

export function buildPaperSummarySchema() {
  return buildJsonSchema(paperSummarySchema);
}

/** Schema plus the rule it cannot express. Throws; call before storing a new summary. */
export function assertPaperSummary(value: unknown): asserts value is PaperSummary {
  const { id, keyPoints, keyPointSources } = paperSummarySchema.parse(value);
  if (keyPointSources && keyPointSources.length !== keyPoints.length) {
    throw new Error(
      `Summary of ${id} has ${keyPointSources.length} source(s) for ${keyPoints.length} key point(s)`,
    );
  }
}
