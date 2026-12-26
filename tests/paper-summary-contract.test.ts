import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import {
  assertPaperSummary,
  buildPaperSummarySchema,
  PAPER_SUMMARY_SCHEMA_FILE_NAME,
  PaperSummary,
} from '../src/paper-summary-contract.js';

const summary: PaperSummary = {
  id: 'https://example.test/papers/vo/1',
  summary: 'Die Vorlage schlägt eine Sanierung vor.',
  keyPoints: ['Kosten: 5.000 Euro.', 'Beginn 2027.'],
  keyPointSources: [
    { file: 'https://example.test/files/2', page: 3, quote: 'Kosten von 5.000 Euro' },
    null,
  ],
  provider: 'opencode-go',
  model: 'mimo-v2.6-pro',
  promptVersion: 'paper-de-v9',
  sourceHash: `sha256:${'a'.repeat(64)}`,
  generatedAt: '2026-12-25T17:48:33.505Z',
};

describe('paper summary contract', () => {
  const validate = new Ajv2020().compile(buildPaperSummarySchema());

  it('accepts summaries with and without sources and tolerates added fields', () => {
    const older = { ...summary, keyPointSources: undefined };
    for (const value of [summary, older, { ...older, keyPoints: [] }]) {
      expect(() => assertPaperSummary(value)).not.toThrow();
      expect(validate({ ...value, added: true })).toBe(true);
    }
  });

  it.each([
    ['a blank summary', { summary: ' ' }],
    ['a blank key point', { keyPoints: ['', 'Beginn 2027.'] }],
    ['a record id in place of the OParl id', { id: '1' }],
    ['page 0', { keyPointSources: [{ ...summary.keyPointSources![0], page: 0 }, null] }],
    ['a source without a quote', { keyPointSources: [{ file: summary.id }, null] }],
    ['a hash without its algorithm', { sourceHash: 'a'.repeat(64) }],
    ['a date without a time', { generatedAt: '2026-12-25' }],
  ])('rejects %s in the published schema and before storing', (_, change) => {
    const broken = { ...summary, ...change };
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperSummary(broken)).toThrow();
  });

  it('rejects sources that do not line up with the key points', () => {
    expect(() => assertPaperSummary({ ...summary, keyPoints: ['Beginn 2027.'] })).toThrow(
      /2 source\(s\) for 1 key point/,
    );
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_SUMMARY_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperSummarySchema()),
    );
  });
});
