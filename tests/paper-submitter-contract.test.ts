import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import {
  assertPaperSubmitterIndex,
  buildPaperSubmitterSchema,
  PAPER_SUBMITTER_SCHEMA_FILE_NAME,
  PaperSubmitterIndex,
} from '../src/paper-submitter-contract.js';
import { listFactions } from '../src/paper-submitters.js';

const index: PaperSubmitterIndex = {
  version: 3,
  factions: Object.fromEntries(
    listFactions().map(({ id, name }) => [id, name]),
  ) as PaperSubmitterIndex['factions'],
  papers: { '99': ['gruene', 'die-linke'] },
};

describe('paper submitter contract', () => {
  const validate = new Ajv2020().compile(buildPaperSubmitterSchema());

  it('accepts a valid index and tolerates added fields', () => {
    expect(() => assertPaperSubmitterIndex(index)).not.toThrow();
    expect(validate({ ...index, added: true })).toBe(true);
  });

  it.each([
    ['another version', { version: 4 }],
    ['an empty submitter list', { papers: { '99': [] } }],
    ['a repeated faction', { papers: { '99': ['cdu', 'cdu'] } }],
    ['a display name in place of an id', { papers: { '99': ['Die Linke'] } }],
    ['a key that is no record id', { papers: { '2019/1012': ['cdu'] } }],
  ])('rejects %s in the published schema and before writing', (_, change) => {
    const broken = { ...index, ...change } as unknown as PaperSubmitterIndex;
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperSubmitterIndex(broken)).toThrow();
  });

  it('rejects a faction missing from the registry', () => {
    const broken = { ...index, papers: { '99': ['neu'] } } as unknown as PaperSubmitterIndex;
    expect(() => assertPaperSubmitterIndex(broken)).toThrow(/unknown faction neu/);
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_SUBMITTER_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperSubmitterSchema()),
    );
  });
});
