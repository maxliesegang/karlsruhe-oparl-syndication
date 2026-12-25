import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import {
  assertPaperRelationIndex,
  buildPaperRelationSchema,
  PAPER_RELATION_SCHEMA_FILE_NAME,
  PaperRelationIndex,
} from '../src/paper-relation-contract.js';

const index: PaperRelationIndex = {
  version: 1,
  papers: {
    '1': { '2': ['cites', 'same-title'], '3': ['subordinated'] },
    '2': { '1': ['cited-by', 'same-title'] },
    '3': { '1': ['superordinated'] },
  },
};

describe('paper relation contract', () => {
  const validate = new Ajv2020().compile(buildPaperRelationSchema());

  it('accepts a valid index and tolerates added fields', () => {
    expect(() => assertPaperRelationIndex(index)).not.toThrow();
    expect(validate({ ...index, added: true })).toBe(true);
  });

  it.each([
    ['another version', { version: 2 }],
    ['an unknown reason', { papers: { '1': { '2': ['similar'] } } }],
    ['a link without a reason', { papers: { '1': { '2': [] } } }],
    ['a repeated reason', { papers: { '1': { '2': ['cites', 'cites'] } } }],
    ['a paper without links', { papers: { '1': {} } }],
    ['a reference in place of a record id', { papers: { '1': { '2019/1012': ['cites'] } } }],
  ])('rejects %s in the published schema and before writing', (_, change) => {
    const broken = { ...index, ...change } as unknown as PaperRelationIndex;
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperRelationIndex(broken)).toThrow();
  });

  it('rejects one-sided, wrongly inverted and self links', () => {
    const papers = (value: PaperRelationIndex['papers']) => ({
      version: 1 as const,
      papers: value,
    });
    expect(() => assertPaperRelationIndex(papers({ '1': { '2': ['cites'] } }))).toThrow(/inverse/);
    expect(() =>
      assertPaperRelationIndex(papers({ '1': { '2': ['cites'] }, '2': { '1': ['cites'] } })),
    ).toThrow(/inverse/);
    expect(() => assertPaperRelationIndex(papers({ '1': { '1': ['same-title'] } }))).toThrow(
      /itself/,
    );
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_RELATION_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperRelationSchema()),
    );
  });
});
