import { pdfService } from './pdf-service.js';
import { delay } from '../async.js';
import { logger } from '../logger.js';

const MAX_CONCURRENT_EXTRACTIONS = 10;
const MAX_QUEUED_EXTRACTIONS = 1000;
const BATCH_DELAY_MS = 1000;

interface ExtractionItem {
  url: string;
  onSuccess: (text: string) => void;
  onFailure?: () => void;
}

/**
 * Manages a queue for PDF text extraction with rate limiting.
 * Processes extractions in batches to avoid overwhelming the server.
 */
class PdfExtractionQueue {
  private queue: ExtractionItem[] = [];
  private pendingExtractions = new Set<Promise<void>>();
  private isProcessing = false;

  /** Adds an extraction task to the queue */
  add(url: string, onSuccess: (text: string) => void, onFailure?: () => void): boolean {
    if (this.queue.length >= MAX_QUEUED_EXTRACTIONS) {
      logger.warn(`Extraction queue full, skipping: ${url}`);
      return false;
    }

    this.queue.push({ url, onSuccess, onFailure });
    logger.debug(`Added PDF extraction to queue. Queue size: ${this.queue.length}`);

    if (!this.isProcessing) {
      void this.processQueue();
    }
    return true;
  }

  /** Waits for all pending extractions to complete */
  async waitForCompletion(): Promise<void> {
    while (this.isProcessing || this.queue.length > 0) {
      await delay(500);
    }

    if (this.pendingExtractions.size > 0) {
      logger.info(`Waiting for ${this.pendingExtractions.size} pending extractions`);
      await Promise.all(this.pendingExtractions);
    }
  }

  private async processQueue(): Promise<void> {
    if (this.queue.length === 0) {
      this.isProcessing = false;
      logger.info('Extraction queue processing completed');
      return;
    }

    this.isProcessing = true;
    const batch = this.queue.splice(0, MAX_CONCURRENT_EXTRACTIONS);
    logger.debug(`Processing ${batch.length} extractions. Remaining: ${this.queue.length}`);

    const batchPromises = batch.map((item) => this.extractOne(item));
    await Promise.all(batchPromises);

    await delay(BATCH_DELAY_MS);
    await this.processQueue();
  }

  private async extractOne({ url, onSuccess, onFailure }: ExtractionItem): Promise<void> {
    const extraction = (async () => {
      logger.debug(`Extracting text from PDF: ${url}`);
      const text = await pdfService.extractTextFromPdf(url).catch((error) => {
        logger.warn('Could not finish PDF extraction.', error);
        return undefined;
      });

      if (text?.trim()) {
        onSuccess(text);
        logger.debug(`Successfully extracted text from: ${url}`);
      } else {
        onFailure?.();
        logger.debug(`Failed to extract text from: ${url}`);
      }
    })();

    this.pendingExtractions.add(extraction);
    try {
      await extraction;
    } finally {
      this.pendingExtractions.delete(extraction);
    }
  }
}

export const pdfExtractionQueue = new PdfExtractionQueue();
