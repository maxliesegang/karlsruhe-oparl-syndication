import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import {
  assertPaperSimilarityIndex,
  buildPaperSimilaritySchema,
  PAPER_SIMILARITY_SCHEMA_FILE_NAME,
  PaperSimilarityIndex,
} from '../src/paper-similarity-contract.js';

const index: PaperSimilarityIndex = { version: 4, papers: { '1': ['3', '2'], '2': ['1'] } };

describe('paper similarity contract', () => {
  const validate = new Ajv2020().compile(buildPaperSimilaritySchema());

  it('accepts one-sided lists of any length and tolerates added fields', () => {
    const longer = { ...index, papers: { '1': ['2', '3', '4', '5', '6', '7'] } };
    for (const value of [index, longer]) {
      expect(() => assertPaperSimilarityIndex(value)).not.toThrow();
      expect(validate({ ...value, added: true })).toBe(true);
    }
  });

  it.each([
    ['another version', { version: 5 }],
    ['an empty list', { papers: { '1': [] } }],
    ['a repeated paper', { papers: { '1': ['2', '2'] } }],
    ['a reference in place of a record id', { papers: { '1': ['2019/1012'] } }],
    ['a reference as key', { papers: { '2019/1012': ['1'] } }],
  ])('rejects %s in the published schema and before writing', (_, change) => {
    const broken = { ...index, ...change };
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperSimilarityIndex(broken)).toThrow();
  });

  it('rejects a paper similar to itself', () => {
    expect(() => assertPaperSimilarityIndex({ version: 4, papers: { '1': ['1'] } })).toThrow(
      /itself/,
    );
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_SIMILARITY_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperSimilaritySchema()),
    );
  });
});
