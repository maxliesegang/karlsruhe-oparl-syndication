import { AxiosError, AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';

import {
  isVoteFile,
  listOpenVoteFiles,
  listVoteFiles,
  readNewVotes,
  VoteFile,
} from '../src/services/paper-vote-index-service.js';
import { PaperVoteIndex } from '../src/paper-vote-contract.js';
import { PanelReading, parsePrintedNumber } from '../src/services/vote-panel-reader.js';
import { Paper } from '../src/types/index.js';

const vote: PanelReading = {
  vote: { total: { ja: 40, nein: 3, enthaltung: 1, keine: 5 }, mayor: 'ja' },
};
const emptyIndex = (): PaperVoteIndex => ({
  version: 1,
  readerVersion: 1,
  groups: {},
  votes: {},
  unreadable: {},
});
const file = (id: string, date = '2024-01-01'): VoteFile => ({
  id,
  url: `https://example.test/${id}.pdf`,
  date,
});
const now = new Date('2026-12-25T12:00:00Z');
const httpError = (status: number) =>
  new AxiosError('failed', undefined, undefined, undefined, { status } as AxiosResponse);

describe('roll call files', () => {
  it('recognises the spellings in the archive', () => {
    expect(isVoteFile({ name: 'Abstimmungsergebnis TOP 8' })).toBe(true);
    expect(isVoteFile({ name: 'Abstimmunsergebnis TOP 8' })).toBe(true);
    expect(isVoteFile({ name: 'TOP 5 Abstimmung' })).toBe(true);
    expect(isVoteFile({ name: 'Anlage 3 zur Abstimmungsvereinbarung' })).toBe(false);
    expect(isVoteFile({ name: 'Vorlage' })).toBe(false);
  });

  it('lists them newest first and once', () => {
    const attachment = (id: string, date: string) => ({
      id: `https://example.test/files/${id}`,
      name: 'Abstimmungsergebnis',
      accessUrl: `https://example.test/${id}.pdf`,
      date,
    });
    const papers = [
      { auxiliaryFile: [attachment('1', '2024-01-01')] },
      { auxiliaryFile: [attachment('2', '2025-01-01'), attachment('1', '2024-01-01')] },
      {},
    ] as unknown as Paper[];
    expect(listVoteFiles(papers).map(({ id }) => id)).toEqual(['2', '1']);
  });
});

describe('readNewVotes', () => {
  it('skips known files, respects the limit and retries failed downloads later', async () => {
    const index = emptyIndex();
    index.unreadable['1'] = 'no-panel';
    const read = vi.fn(async ({ id }: VoteFile): Promise<PanelReading> => {
      if (id === '2') throw new Error('timeout');
      return id === '3' ? { unreadable: 'totals-differ' } : vote;
    });
    const files = ['1', '2', '3', '4', '5'].map((id) => file(id));
    expect(await readNewVotes(index, files, [read], 3, now)).toEqual({
      read: 1,
      unreadable: 1,
      missing: 0,
      failed: 1,
      remaining: 1,
    });
    expect(Object.keys(index.votes)).toEqual(['4']);
    expect(index.unreadable).toEqual({ '1': 'no-panel', '3': 'totals-differ' });
    expect(index.missing).toBeUndefined();
  });

  it('remembers a 404 on an older file only, and no other failure', async () => {
    const index = emptyIndex();
    const read = async ({ id }: VoteFile): Promise<PanelReading> => {
      throw httpError(id === 'broken' ? 503 : 404);
    };
    const files = [file('recent', '2026-12-10'), file('broken'), file('gone')];
    const result = await readNewVotes(index, files, [read], 10, now);
    expect(result).toMatchObject({ missing: 1, failed: 2 });
    expect(index.missing).toEqual({ gone: '2026-12-25' });
    expect(listOpenVoteFiles(index, files, now).map(({ id }) => id)).toEqual(['recent', 'broken']);
  });

  it('retries a missing file after 30 days, behind new files, and forgets it once read', async () => {
    const index = { ...emptyIndex(), missing: { '9': '2026-11-25', '8': '2026-11-26' } };
    const files = ['9', '8', '1'].map((id) => file(id));
    expect(listOpenVoteFiles(index, files, now).map(({ id }) => id)).toEqual(['1', '9']);
    await readNewVotes(index, files, [async () => vote], 10, now);
    expect(Object.keys(index.votes)).toEqual(['1', '9']);
    expect(index.missing).toEqual({ '8': '2026-11-26' });
  });
});

describe('parsePrintedNumber', () => {
  it('undoes the doubled single digit and rejects anything unclear', () => {
    expect(parsePrintedNumber('43\n', 2)).toBe(43);
    expect(parsePrintedNumber('00', 2)).toBe(0);
    expect(parsePrintedNumber('66', 1)).toBe(6);
    expect(parsePrintedNumber('68', 1)).toBeUndefined();
    expect(parsePrintedNumber('4', 2)).toBeUndefined();
  });
});
