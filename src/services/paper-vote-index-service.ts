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
import { stores } from '../store/index.js';
import { OParlFile, Paper } from '../types/index.js';
import { listVoteGroups, VoteGroupId } from '../vote-panel-labels.js';
import { PanelReading, PanelVote, UnreadableReason, VotePanelReader } from './vote-panel-reader.js';

export const PAPER_VOTE_INDEX_FILE_NAME = 'paper-votes.json';

/** Bump when the shape changes, so a viewer can detect an index it does not understand. */
export const PAPER_VOTE_INDEX_VERSION = 1 as const;

/**
 * Bump after teaching the reader another panel design: files it could not read are
 * then tried again. Votes already read stay, they matched the printed totals.
 */
export const VOTE_READER_VERSION = 1;

/**
 * Published as `docs/paper-votes.json`, and also this step's memory of what it has
 * already read.
 *
 * Keyed by the numeric id at the end of the OParl file id, not by paper: a paper can
 * carry one roll call per point voted on, told apart only by the file's name.
 *
 * The panel shows every member by name. The index deliberately holds counts only.
 */
export interface PaperVoteIndex {
  version: typeof PAPER_VOTE_INDEX_VERSION;
  readerVersion: number;
  /** Group id to display name. Joint groups such as "FW/FÜR" have an id of their own. */
  groups: Record<VoteGroupId, string>;
  votes: Record<string, PanelVote>;
  /** Files without a usable result, so that they are not downloaded in every run. */
  unreadable: Record<string, UnreadableReason>;
}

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
    groups: Object.fromEntries(
      listVoteGroups().map((group) => [group.id, group.name]),
    ) as PaperVoteIndex['groups'],
    votes: {},
    unreadable: {},
  };
}

async function loadIndex(): Promise<PaperVoteIndex> {
  const stored = await readJsonFromDocs<PaperVoteIndex>(PAPER_VOTE_INDEX_FILE_NAME);
  const index = createEmptyIndex();
  if (stored?.version !== PAPER_VOTE_INDEX_VERSION) return index;
  index.votes = stored.votes;
  if (stored.readerVersion === VOTE_READER_VERSION) index.unreadable = stored.unreadable;
  return index;
}

/** Downloads one file and reads it. Throws when the download fails, so it is retried. */
export type VoteFileReader = (file: VoteFile) => Promise<PanelReading>;

/**
 * Reads up to `limit` new roll calls into the index. A failed download leaves no
 * trace and is tried again in the next run.
 */
export async function readNewVotes(
  index: PaperVoteIndex,
  files: readonly VoteFile[],
  readers: readonly VoteFileReader[],
  limit: number,
): Promise<{ read: number; unreadable: number; failed: number; remaining: number }> {
  const open = files.filter((file) => !index.votes[file.id] && !index.unreadable[file.id]);
  const queue = open.slice(0, limit);
  const result = { read: 0, unreadable: 0, failed: 0, remaining: open.length - queue.length };

  await Promise.all(
    readers.map(async (read) => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          const reading = await read(file);
          if ('vote' in reading) {
            index.votes[file.id] = reading.vote;
            result.read++;
          } else {
            index.unreadable[file.id] = reading.unreadable;
            result.unreadable++;
          }
        } catch (error) {
          result.failed++;
          logger.warn(`Could not read roll call ${file.url}: ${(error as Error).message}`);
        }
      }
    }),
  );
  return result;
}

/** Brings `docs/paper-votes.json` up to date with the roll calls in the archive. */
export async function updatePaperVoteIndex(): Promise<void> {
  const index = await loadIndex();
  const files = listVoteFiles(stores.papers.getAll());
  const hasNewFiles = files.some((file) => !index.votes[file.id] && !index.unreadable[file.id]);

  if (hasNewFiles && config.votePanelMaxFilesPerRun > 0) {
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
      );
      logger.info(
        `Roll calls: ${result.read} read, ${result.unreadable} unreadable, ` +
          `${result.failed} failed, ${result.remaining} left for later runs`,
      );
    } finally {
      await Promise.all(panelReaders.map((panelReader) => panelReader.close()));
    }
  }

  await atomicWriteFile(docsPath(PAPER_VOTE_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Published ${Object.keys(index.votes).length} roll call(s) to ${PAPER_VOTE_INDEX_FILE_NAME}`,
  );
}
