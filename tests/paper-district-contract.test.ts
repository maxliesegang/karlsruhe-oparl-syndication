import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import { listDistricts } from '../src/karlsruhe-districts.js';
import {
  assertPaperDistrictIndex,
  buildPaperDistrictSchema,
  PAPER_DISTRICT_SCHEMA_FILE_NAME,
  PaperDistrictIndex,
} from '../src/paper-district-contract.js';

const index: PaperDistrictIndex = {
  version: 5,
  classifierVersion: 5,
  districts: listDistricts(),
  papers: { '99': { primary: ['Durlach'], mentioned: ['Neureut'] } },
};

describe('paper district contract', () => {
  const validate = new Ajv2020().compile(buildPaperDistrictSchema());

  it('accepts a valid index, newer rules and added fields', () => {
    expect(() => assertPaperDistrictIndex(index)).not.toThrow();
    expect(validate({ ...index, classifierVersion: 6, added: true })).toBe(true);
  });

  it.each([
    ['another version', { version: 6 }],
    ['an entry without a district', { papers: { '99': {} } }],
    ['an empty list', { papers: { '99': { primary: [] } } }],
    ['a repeated district', { papers: { '99': { primary: ['Durlach', 'Durlach'] } } }],
    ['a reference as key', { papers: { '2019/1012': { primary: ['Durlach'] } } }],
  ])('rejects %s in the published schema and before writing', (_, change) => {
    const broken = { ...index, ...change } as unknown as PaperDistrictIndex;
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperDistrictIndex(broken)).toThrow();
  });

  it('rejects unknown districts and one that is both primary and mentioned', () => {
    const withEntry = (entry: object) =>
      ({ ...index, papers: { '99': entry } }) as unknown as PaperDistrictIndex;
    expect(() => assertPaperDistrictIndex(withEntry({ primary: ['Atlantis'] }))).toThrow(
      /unknown district Atlantis/,
    );
    expect(() =>
      assertPaperDistrictIndex(withEntry({ primary: ['Durlach'], mentioned: ['Durlach'] })),
    ).toThrow(/twice/);
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_DISTRICT_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperDistrictSchema()),
    );
  });
});
