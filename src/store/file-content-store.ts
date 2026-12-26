import { fingerprint, generationFailures } from './failure-store.js';
import { documentTime } from '../services/pdf-extraction-policy.js';
import type { OParlFile } from '../types/index.js';
import { BaseStore } from './base-store.js';
import { config } from '../config.js';
import { FileContent } from '../types/file-content.js';
import { isRecentFileDate } from '../dates.js';
import { pdfExtractionQueue } from '../services/pdf-extraction-queue.js';
import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { logger } from '../logger.js';
import path from 'path';
import fs from 'fs/promises';
import {
  buildRecordFileNameIndex,
  mapInBatches,
  listJsonFileNames,
  readLegacyRecordArray,
  removeOrphanJsonFiles,
} from './record-files.js';

/** Directory holding the per-record metadata (.json) and extracted text (.txt). */
const FILE_CONTENT_DIRECTORY = 'file-contents';
/** Legacy monolithic index, migrated to per-record files then deleted. */
const LEGACY_INDEX_FILE_NAME = 'file-contents.json';
// Obsolete: extracted text used to be duplicated into bulk-load chunk files.
// Per-record files (CONTENT_DIR) are now the single source of truth; this
// directory is removed on the next persist. See AGENTS.md.
const OBSOLETE_CHUNKS_DIRECTORY = 'file-contents-chunks';

/**
 * Metadata record persisted per file as `docs/file-contents/<fileId>.json`,
 * co-located next to its extracted-text `docs/file-contents/<fileId>.txt`. It
 * deliberately excludes the (potentially large) extracted text, which lives
 * only in the .txt file. `<fileId>` is `sanitizeRecordId(extractRecordId(id))`,
 * matching the .txt naming so a metadata record and its text share a basename.
 */
interface PersistedFileContentMetadata {
  id: string;
  downloadUrl: string;
  fileModified: string;
  lastModifiedExtractedDate?: string;
  hasExtractedText: boolean;
}

/**
 * Stores file metadata as one canonical JSON object per record so git only
 * re-blobs the handful of records that changed each run, instead of rewriting a
 * ~56 MB monolithic index. Extracted PDF text stays in the sibling .txt files.
 *
 * Unlike papers/meetings this store cannot extend {@link PerRecordStore}: it
 * carries extra extraction concerns (the `changedFileIds` re-resolution signal
 * and in-place mutation as extractions complete), so it mirrors that store's
 * canonical-serialization, dirty-tracking and orphan-sweep pattern here.
 */
class FileContentStore extends BaseStore<FileContent> {
  private persistedRecordCount = 0;
  private changedFileIds: Set<string> = new Set();
  /**
   * Exact on-disk content of each record's metadata file, keyed by id. Lets
   * persist rewrite only the records whose canonical metadata actually changed.
   */
  private persistedMetadataById: Map<string, string> = new Map();
  /** Text files whose in-memory content changed and must be flushed. */
  private dirtyTextIds: Set<string> = new Set();

  /**
   * Optional base directory override, used only by tests so persistence never
   * touches the real docs/ tree. Production leaves this undefined and resolves
   * against the published docs directory.
   */
  constructor(private readonly baseDir?: string) {
    super();
  }

  readonly storageFileName = LEGACY_INDEX_FILE_NAME;

  private contentDirectory(): string {
    return this.baseDir
      ? path.join(this.baseDir, FILE_CONTENT_DIRECTORY)
      : docsPath(FILE_CONTENT_DIRECTORY);
  }

  private legacyIndexPath(): string {
    return this.baseDir
      ? path.join(this.baseDir, LEGACY_INDEX_FILE_NAME)
      : docsPath(LEGACY_INDEX_FILE_NAME);
  }

  private obsoleteChunksDirectory(): string {
    return this.baseDir
      ? path.join(this.baseDir, OBSOLETE_CHUNKS_DIRECTORY)
      : docsPath(OBSOLETE_CHUNKS_DIRECTORY);
  }

  private metadataPath(id: string): string {
    return path.join(this.contentDirectory(), `${recordBasename(id)}.json`);
  }

  private textPath(id: string): string {
    return path.join(this.contentDirectory(), `${recordBasename(id)}.txt`);
  }

  private toPersistedMetadata(item: FileContent): PersistedFileContentMetadata {
    return {
      id: item.id,
      downloadUrl: item.downloadUrl,
      fileModified: item.fileModified,
      lastModifiedExtractedDate: item.lastModifiedExtractedDate,
      hasExtractedText: !!item.extractedText,
    };
  }

  drainChangedFileIds(): string[] {
    const ids = Array.from(this.changedFileIds);
    this.changedFileIds.clear();
    return ids;
  }

  override add(file: FileContent): void {
    const existing = this.getById(file.id);
    if (file.extractedText && existing?.extractedText !== file.extractedText) {
      this.dirtyTextIds.add(file.id);
    }
    super.add(file);
  }

  upsertFileMetadata(incomingFile: FileContent): void {
    const existing = this.getById(incomingFile.id);
    if (!existing) {
      this.add(incomingFile);
      return;
    }

    const fileModifiedChanged = existing.fileModified !== incomingFile.fileModified;
    const metadataChanged =
      existing.downloadUrl !== incomingFile.downloadUrl || fileModifiedChanged;

    if (!metadataChanged) return;

    existing.downloadUrl = incomingFile.downloadUrl;
    existing.fileModified = incomingFile.fileModified;

    if (fileModifiedChanged) {
      // Keep the last successful extraction until the new version can actually
      // be read. A 401/403 may mean access was withdrawn, not that the old text
      // ceased to be useful. The differing extraction date marks it as stale.
      this.changedFileIds.add(existing.id);
    }

    if (!config.extractPdfText) {
      return;
    }

    this.scheduleExtractionIfNeeded(existing);
  }

  protected onItemLoad(file: FileContent): void {
    this.scheduleExtractionIfNeeded(file);
  }

  protected onItemAdd(file: FileContent): void {
    this.scheduleExtractionIfNeeded(file);
  }

  private readonly dates = new Map<string, number>();
  private readonly scheduled = new Map<string, string>();
  registerDocumentDate(file: OParlFile) {
    this.dates.set(file.id, documentTime(file));
  }
  private recent(file: FileContent) {
    const date = this.dates.get(file.id);
    return isRecentFileDate(date === undefined ? file.fileModified : new Date(date).toISOString());
  }
  private applyExtractedText(file: FileContent, text: string, extractedForModified: string): void {
    const changed =
      file.extractedText !== text || file.lastModifiedExtractedDate !== extractedForModified;
    file.extractedText = text;
    file.lastModifiedExtractedDate = extractedForModified;
    if (changed) {
      this.changedFileIds.add(file.id);
      this.dirtyTextIds.add(file.id);
    }
  }

  private needsExtraction(file: FileContent) {
    return !file.extractedText || file.lastModifiedExtractedDate !== file.fileModified;
  }

  private scheduleExtractionIfNeeded(file: FileContent, historical = false): boolean {
    if (
      !config.extractPdfText ||
      !this.needsExtraction(file) ||
      (!historical && !this.recent(file))
    )
      return false;
    const { fileModified, downloadUrl, id } = file;
    const key = 'pdf:' + id;
    const input = fingerprint(fileModified, downloadUrl);
    if (this.scheduled.get(id) === input || generationFailures.cooling(key, input, !historical))
      return false;
    const current = () => file.fileModified === fileModified && file.downloadUrl === downloadUrl;
    const accepted = pdfExtractionQueue.add(
      downloadUrl,
      (text) => {
        if (!current()) return;
        this.applyExtractedText(file, text, fileModified);
        generationFailures.reset(key);
      },
      () => {
        if (current()) generationFailures.fail(key, input);
      },
    );
    if (accepted) this.scheduled.set(id, input);
    return accepted;
  }

  /** Called once after the current queue drains. Never discard historical text. */
  async backfillHistoricalPdfs(limit = config.pdfBackfillMaxItemsPerRun) {
    if (!config.extractPdfText) return;
    const files = this.getAll();
    const missing = files.filter((file) => this.needsExtraction(file));
    const time = (file: FileContent) =>
      this.dates.get(file.id) ?? (Date.parse(file.fileModified) || 0);
    const historical = missing
      .filter((file) => !this.recent(file))
      .sort((a, b) => time(b) - time(a) || a.id.localeCompare(b.id, 'en'));
    let scheduled = 0;
    for (const file of historical) {
      if (scheduled >= limit) break;
      if (this.scheduleExtractionIfNeeded(file, true)) scheduled++;
    }
    if (scheduled) await this.waitForPendingExtractions();
    logger.info(
      `PDF coverage: ${files.length - missing.filter((f) => this.needsExtraction(f)).length}/${files.length} current. Historical: ${scheduled} scheduled of ${historical.length} outstanding.`,
    );
  }

  override removeById(id: string): boolean {
    const removed = super.removeById(id);
    if (removed) {
      // No record left to write; its metadata file is unlinked by the orphan
      // sweep on the next persist (a removed record is, by definition, orphaned).
      this.persistedMetadataById.delete(id);
    }
    return removed;
  }

  /** Wait until queued PDF work has updated the in-memory records. */
  async waitForPendingExtractions(): Promise<void> {
    await pdfExtractionQueue.waitForCompletion();
  }

  async saveToDisk(): Promise<void> {
    await this.waitForPendingExtractions();
    logger.info('Persisting file contents to disk');

    const dir = this.contentDirectory();
    await fs.mkdir(dir, { recursive: true });

    const fileContents = this.getAll();
    logger.info(
      `${fileContents.length - this.persistedRecordCount} new items. Total: ${fileContents.length}`,
    );

    // Map every current record to its metadata filename, failing loudly on any
    // collision rather than silently overwriting one record with another.
    const currentJsonFiles = buildRecordFileNameIndex(
      FILE_CONTENT_DIRECTORY,
      fileContents.map((item) => item.id),
    );

    // Write only the metadata records whose canonical serialization changed.
    const metadataWrites: Array<{ item: FileContent; canonical: string }> = [];
    for (const item of fileContents) {
      const canonical = canonicalStringify(this.toPersistedMetadata(item));
      if (this.persistedMetadataById.get(item.id) === canonical) continue;
      metadataWrites.push({ item, canonical });
    }
    await mapInBatches(metadataWrites, ({ item, canonical }) =>
      atomicWriteFile(this.metadataPath(item.id), canonical),
    );
    for (const { item, canonical } of metadataWrites) {
      this.persistedMetadataById.set(item.id, canonical);
    }
    const written = metadataWrites.length;

    // Extracted text can be large, so only flush files changed in this process.
    // Loaded text starts clean; new and successfully re-extracted text is dirty.
    const dirtyTextItems = fileContents.filter((item) => this.dirtyTextIds.has(item.id));
    await this.writeExtractedTextFiles(dirtyTextItems);

    // Remove orphan metadata files only after every write has succeeded, so an
    // interrupted write never triggers destructive deletion. Scoped to *.json so
    // the sibling .txt files are never touched.
    const removed = await removeOrphanJsonFiles(dir, currentJsonFiles, {
      storeName: FILE_CONTENT_DIRECTORY,
      priorRecordCount: this.persistedRecordCount,
    });

    // One-time migration cutover: once per-record metadata exists, the legacy
    // monolithic index is obsolete. force:true makes this a no-op when absent.
    await fs.rm(this.legacyIndexPath(), { force: true });
    // Drop the now-obsolete bulk-load chunk directory (idempotent once gone).
    await fs.rm(this.obsoleteChunksDirectory(), { recursive: true, force: true });

    const withoutExtractedTextCount = fileContents.filter(
      (f) => !f.lastModifiedExtractedDate,
    ).length;
    logger.info(
      `file-contents/: ${written} metadata written, ${removed} removed, ` +
        `${withoutExtractedTextCount}/${fileContents.length} without extracted text`,
    );
    this.persistedRecordCount = fileContents.length;
    this.dirtyTextIds.clear();
  }

  private async writeExtractedTextFiles(items: FileContent[]): Promise<void> {
    const itemsWithText = items.filter(
      (item): item is FileContent & { extractedText: string } => !!item.extractedText,
    );
    await mapInBatches(itemsWithText, (item) =>
      atomicWriteFile(this.textPath(item.id), item.extractedText),
    );
    logger.info(`Wrote ${itemsWithText.length} individual text files`);
  }

  async loadFromDisk(): Promise<void> {
    const dir = this.contentDirectory();
    const metadataFiles = await listJsonFileNames(dir);

    if (metadataFiles && metadataFiles.length > 0) {
      await this.loadFromPerRecordFiles(dir, metadataFiles);
      return;
    }

    await this.migrateFromLegacyIndex();
  }

  private async loadFromPerRecordFiles(dir: string, metadataFiles: string[]): Promise<void> {
    const loadedMetadata = await mapInBatches(metadataFiles, async (filename) => {
      const raw = await fs.readFile(path.join(dir, filename), 'utf8');
      const entry = JSON.parse(raw) as PersistedFileContentMetadata;
      // Snapshot the exact on-disk bytes so an unchanged record is not rewritten.
      this.persistedMetadataById.set(entry.id, raw);
      return entry;
    });

    const count = await this.hydrate(loadedMetadata);
    logger.info(`Loaded ${count} file content records`);
  }

  /**
   * Loads the legacy `docs/file-contents.json` array when no per-record metadata
   * files exist yet, leaving `persistedMetadataById` empty so the next persist
   * writes every per-record file and deletes the legacy index. One-time cutover.
   */
  private async migrateFromLegacyIndex(): Promise<void> {
    const legacyMetadata = await readLegacyRecordArray<PersistedFileContentMetadata>(
      this.legacyIndexPath(),
    );
    if (!legacyMetadata) {
      logger.info('No file contents found. Starting fresh.');
      return;
    }

    // persistedMetadataById is left empty on purpose, so the next persist writes
    // every per-record file and then deletes the legacy index.
    const count = await this.hydrate(legacyMetadata);
    logger.info(
      `Migrating ${count} records from legacy ${LEGACY_INDEX_FILE_NAME} to ${FILE_CONTENT_DIRECTORY}/`,
    );
  }

  /**
   * Turns persisted metadata into the in-memory records, attaches the co-located
   * extracted text, and schedules any re-extraction. Shared by the per-record
   * load and the legacy migration, which differ only in where the metadata came
   * from. Returns the number of records now held.
   */
  private async hydrate(entries: readonly PersistedFileContentMetadata[]): Promise<number> {
    this.scheduled.clear();
    const fileContentsById = new Map<string, FileContent>();
    const idsWithText = new Set<string>();

    for (const entry of entries) {
      fileContentsById.set(entry.id, {
        id: entry.id,
        downloadUrl: entry.downloadUrl,
        fileModified: entry.fileModified,
        lastModifiedExtractedDate: entry.lastModifiedExtractedDate,
        extractedText: undefined,
      });
      if (entry.hasExtractedText) idsWithText.add(entry.id);
    }

    await this.loadTextForItems(fileContentsById, idsWithText);

    for (const item of fileContentsById.values()) {
      this.onItemLoad(item);
    }

    this.itemsById = fileContentsById;
    this.persistedRecordCount = fileContentsById.size;
    return fileContentsById.size;
  }

  private async loadTextForItems(
    fileContentsById: Map<string, FileContent>,
    idsWithText: Set<string>,
  ): Promise<void> {
    const loaded = await mapInBatches([...idsWithText], async (id) => {
      const item = fileContentsById.get(id);
      if (!item) return false;
      try {
        const text = await fs.readFile(this.textPath(id), 'utf8');
        if (text) {
          item.extractedText = text;
          return true;
        }
      } catch {
        // Individual text file missing; it will be re-extracted.
      }
      return false;
    });
    logger.info(`Loaded ${loaded.filter(Boolean).length} extracted-text files`);
  }

  clear(): void {
    super.clear();
    this.changedFileIds.clear();
    this.scheduled.clear();
    this.dates.clear();
    this.dirtyTextIds.clear();
    // Keep persistedMetadataById: --clear-cache only wipes in-memory records, and
    // the on-disk snapshot still describes what is physically on disk.
  }
}

export const fileContentStore = new FileContentStore();
export { FileContentStore };
