import { PerRecordStore } from './per-record-store.js';
import { PaperLocationJudgment } from '../types/index.js';

/** Content-addressed LLM place judgments, kept separate from authoritative OParl records. */
export class PaperLocationJudgmentStore extends PerRecordStore<PaperLocationJudgment> {
  readonly storageFileName = 'paper-location-judgments.json';
  readonly recordDirectoryName = 'locations/papers';
}

export const paperLocationJudgmentStore = new PaperLocationJudgmentStore();
