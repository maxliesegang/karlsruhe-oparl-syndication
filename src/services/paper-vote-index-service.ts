import axios from 'axios';
import { createRetryingHttpClient } from '../api/http-client.js';
import { config } from '../config.js';
import { PDF_MIME_TYPE } from '../constants.js';
import {
  atomicWriteFile,
  canonicalStringify,
  docsPath,
  extractRecordId,
  readJsonFromDocs,
} from '../docs-files.js';
import { logger } from '../logger.js';
import {
  assertPaperVoteIndex,
  buildPaperVoteSchema,
  PAPER_VOTE_INDEX_FILE_NAME,
  PAPER_VOTE_INDEX_VERSION,
  PAPER_VOTE_SCHEMA_FILE_NAME,
  PaperVoteIndex,
} from '../paper-vote-contract.js';
import { stores } from '../store/index.js';
import { OParlFile, Paper } from '../types/index.js';
import { listVoteGroups } from '../vote-panel-labels.js';
import { PanelReading, VotePanelReader } from './vote-panel-reader.js';

/**
 * Bump after teaching the reader another panel design: files it could not read are
 * then tried again. Votes already read stay, they matched the printed totals.
 */
export const VOTE_READER_VERSION = 1;

/**
 * How long a file the city lists but does not serve (HTTP 404) is left alone. A file
 * younger than this is tried every run: its picture may simply not be uploaded yet.
 */
export const MISSING_VOTE_FILE_RETRY_DAYS = 30;

export interface VoteFile {
  id: string;
  url: string;
  date: string;
}

/** Spelling varies ("Abstimmunsergebnis", "TOP 5 Abstimmung"), the word stem does not. */
export function isVoteFile(file: Pick<OParlFile, 'name'>): boolean {
  return /abstimm/i.test(file.name ?? '') && !/vereinbarung/i.test(file.name ?? '');
}

/** All published roll calls, newest first. */
export function listVoteFiles(papers: readonly Paper[]): VoteFile[] {
  const files = new Map<string, VoteFile>();
  for (const paper of papers) {
    for (const file of paper.auxiliaryFile ?? []) {
      const url = file.accessUrl ?? file.downloadUrl;
      if (!isVoteFile(file) || !url) continue;
      const id = extractRecordId(file.id);
      files.set(id, { id, url, date: file.date ?? paper.date ?? '' });
    }
  }
  return [...files.values()].sort(
    (left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id),
  );
}

function createEmptyIndex(): PaperVoteIndex {
  return {
    version: PAPER_VOTE_INDEX_VERSION,
    readerVersion: VOTE_READER_VERSION,
    groups: Object.fromEntries(listVoteGroups().map((group) => [group.id, group.name])),
    votes: {},
    unreadable: {},
  };
}

async function loadIndex(): Promise<PaperVoteIndex> {
  const stored = await readJsonFromDocs<PaperVoteIndex>(PAPER_VOTE_INDEX_FILE_NAME);
  const index = createEmptyIndex();
  if (stored?.version !== PAPER_VOTE_INDEX_VERSION) return index;
  index.votes = stored.votes;
  if (stored.missing) index.missing = stored.missing;
  if (stored.readerVersion === VOTE_READER_VERSION) index.unreadable = stored.unreadable;
  return index;
}

/** Downloads one file and reads it. Throws when the download fails, so it is retried. */
export type VoteFileReader = (file: VoteFile) => Promise<PanelReading>;

function dayBefore(now: Date, days: number): string {
  const day = new Date(now);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
}

/** Files to try now: new ones first, then missing ones whose last check is long enough ago. */
export function listOpenVoteFiles(
  index: PaperVoteIndex,
  files: readonly VoteFile[],
  now: Date,
): VoteFile[] {
  const retryBefore = dayBefore(now, MISSING_VOTE_FILE_RETRY_DAYS);
  const open = files.filter((file) => !index.votes[file.id] && !index.unreadable[file.id]);
  return [
    ...open.filter((file) => !index.missing?.[file.id]),
    ...open.filter((file) => {
      const lastChecked = index.missing?.[file.id];
      return lastChecked !== undefined && lastChecked <= retryBefore;
    }),
  ];
}

/**
 * Reads up to `limit` open roll calls into the index. A 404 on an older file is
 * remembered; any other failed download leaves no trace and is tried again next run.
 */
export async function readNewVotes(
  index: PaperVoteIndex,
  files: readonly VoteFile[],
  readers: readonly VoteFileReader[],
  limit: number,
  now: Date,
): Promise<{
  read: number;
  unreadable: number;
  missing: number;
  failed: number;
  remaining: number;
}> {
  const open = listOpenVoteFiles(index, files, now);
  const missing = { ...index.missing };
  const queue = open.slice(0, limit);
  const result = {
    read: 0,
    unreadable: 0,
    missing: 0,
    failed: 0,
    remaining: open.length - queue.length,
  };

  await Promise.all(
    readers.map(async (read) => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          const reading = await read(file);
          delete missing[file.id];
          if ('vote' in reading) {
            index.votes[file.id] = reading.vote;
            result.read++;
          } else {
            index.unreadable[file.id] = reading.unreadable;
            result.unreadable++;
          }
        } catch (error) {
          const isMissing = axios.isAxiosError(error) && error.response?.status === 404;
          if (isMissing && file.date.slice(0, 10) <= dayBefore(now, MISSING_VOTE_FILE_RETRY_DAYS)) {
            missing[file.id] = now.toISOString().slice(0, 10);
            result.missing++;
            continue;
          }
          result.failed++;
          logger.warn(`Could not read roll call ${file.url}: ${(error as Error).message}`);
        }
      }
    }),
  );
  if (Object.keys(missing).length > 0) index.missing = missing;
  else delete index.missing;
  return result;
}

/** Brings `docs/paper-votes.json` up to date with the roll calls in the archive. */
export async function updatePaperVoteIndex(): Promise<void> {
  const index = await loadIndex();
  const files = listVoteFiles(stores.papers.getAll());
  const now = new Date();

  if (listOpenVoteFiles(index, files, now).length > 0 && config.votePanelMaxFilesPerRun > 0) {
    const httpClient = createRetryingHttpClient();
    const panelReaders: VotePanelReader[] = [];
    try {
      for (let count = 0; count < config.votePanelConcurrency; count++) {
        panelReaders.push(await VotePanelReader.create());
      }
      const result = await readNewVotes(
        index,
        files,
        panelReaders.map((panelReader) => async (file: VoteFile) => {
          const response = await httpClient.get<ArrayBuffer>(file.url, {
            responseType: 'arraybuffer',
            headers: { Accept: PDF_MIME_TYPE },
            timeout: config.pdfDownloadTimeoutMs,
            maxContentLength: config.pdfMaxContentBytes,
          });
          return panelReader.readPdf(new Uint8Array(response.data));
        }),
        config.votePanelMaxFilesPerRun,
        now,
      );
      logger.info(
        `Roll calls: ${result.read} read, ${result.unreadable} unreadable, ` +
          `${result.missing} missing, ${result.failed} failed, ${result.remaining} left for later runs`,
      );
    } finally {
      await Promise.all(panelReaders.map((panelReader) => panelReader.close()));
    }
  }

  assertPaperVoteIndex(index);
  await atomicWriteFile(
    docsPath(PAPER_VOTE_SCHEMA_FILE_NAME),
    canonicalStringify(buildPaperVoteSchema()),
  );
  await atomicWriteFile(docsPath(PAPER_VOTE_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Published ${Object.keys(index.votes).length} roll call(s) to ${PAPER_VOTE_INDEX_FILE_NAME}`,
  );
}
