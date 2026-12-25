import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import {
  assertPaperVoteIndex,
  buildPaperVoteSchema,
  PAPER_VOTE_SCHEMA_FILE_NAME,
  PaperVoteIndex,
} from '../src/paper-vote-contract.js';
import { listVoteGroups } from '../src/vote-panel-labels.js';

const index = (): PaperVoteIndex => ({
  version: 1,
  readerVersion: 1,
  groups: Object.fromEntries(listVoteGroups().map(({ id, name }) => [id, name])),
  votes: {
    '1': {
      total: { ja: 3, nein: 2 },
      mayor: 'ja',
      groups: { cdu: { ja: 2 }, 'fw-fuer': { nein: 2 } },
    },
    '2': { total: { ja: 48, keine: 1 }, mayor: 'ja' },
  },
  unreadable: { '3': 'no-panel' },
});

describe('paper vote contract', () => {
  const validate = new Ajv2020().compile(buildPaperVoteSchema());

  it('accepts a valid index and tolerates added fields', () => {
    expect(() => assertPaperVoteIndex(index())).not.toThrow();
    expect(validate({ ...index(), added: true })).toBe(true);
    const withMissing = { ...index(), missing: { '4': '2026-12-25' } };
    expect(() => assertPaperVoteIndex(withMissing)).not.toThrow();
    expect(validate(withMissing)).toBe(true);
  });

  it.each([
    ['another version', { version: 2 }],
    ['a zero count', { votes: { '1': { total: { ja: 49, nein: 0 }, mayor: 'ja' } } }],
    ['an unknown choice', { votes: { '1': { total: { vielleicht: 49 }, mayor: 'ja' } } }],
    ['a vote without the mayor', { votes: { '1': { total: { ja: 49 } } } }],
    ['a missing file without a day', { missing: { '4': 'gestern' } }],
    ['a key that is no file number', { votes: { 'papers/1': { total: {}, mayor: 'ja' } } }],
  ])('rejects %s in the published schema and before writing', (_, change) => {
    const broken = { ...index(), ...change } as unknown as PaperVoteIndex;
    expect(validate(broken)).toBe(false);
    expect(() => assertPaperVoteIndex(broken)).toThrow();
  });

  it('rejects groups that do not add up, unknown groups and contradictory files', () => {
    const wrongSum = index();
    wrongSum.votes['1'].total = { ja: 2, nein: 3 };
    expect(() => assertPaperVoteIndex(wrongSum)).toThrow(/add up/);

    const unknownGroup = index();
    unknownGroup.votes['1'].groups = { cdu: { ja: 2 }, neu: { nein: 2 } };
    expect(() => assertPaperVoteIndex(unknownGroup)).toThrow(/unknown group neu/);

    const contradictory = index();
    contradictory.unreadable['1'] = 'no-panel';
    expect(() => assertPaperVoteIndex(contradictory)).toThrow(/both/);
    for (const id of ['1', '3']) {
      expect(() => assertPaperVoteIndex({ ...index(), missing: { [id]: '2026-12-25' } })).toThrow(
        /both/,
      );
    }
  });

  it('matches the committed schema', async () => {
    expect(await fs.readFile(docsPath(PAPER_VOTE_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildPaperVoteSchema()),
    );
  });
});
