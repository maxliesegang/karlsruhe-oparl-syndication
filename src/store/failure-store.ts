import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { atomicWriteFile, canonicalStringify } from '../docs-files.js';
import { logger } from '../logger.js';

const record = z.object({
  inputFingerprint: z.string(),
  consecutiveFailures: z.number().int().positive(),
  lastFailedAt: z.string().datetime(),
});
const history = z.record(z.string(), record);
const delays = [0, 1, 3, 7, 14, 30];

export function fingerprint(...parts: string[]) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

/** Only failed inputs survive the run. Never persist prompts, errors or credentials. */
export class FailureStore {
  private records = new Map<string, z.infer<typeof record>>();
  private dirty = false;
  constructor(
    private readonly file = path.resolve(
      import.meta.dirname,
      '../../data/generation-failures.json',
    ),
  ) {}
  clear() {
    this.records.clear();
    this.dirty = false;
  }
  async loadFromDisk() {
    this.clear();
    try {
      const saved = history.parse(JSON.parse(await readFile(this.file, 'utf8')));
      this.records = new Map(Object.entries(saved));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
        logger.warn('Cannot read generation failure history.', error);
    }
  }
  async saveToDisk() {
    if (!this.dirty) return;
    await atomicWriteFile(this.file, canonicalStringify(Object.fromEntries(this.records)));
    this.dirty = false;
  }
  reset(key: string) {
    if (this.records.delete(key)) this.dirty = true;
  }
  cooling(key: string, input: string, immediate: boolean, now = Date.now()) {
    const previous = this.records.get(key);
    if (!previous) return false;
    if (previous.inputFingerprint !== input) {
      this.reset(key);
      return false;
    }
    const days = delays[Math.min(previous.consecutiveFailures, delays.length) - 1];
    return now < Date.parse(previous.lastFailedAt) + Math.min(days, immediate ? 1 : 30) * 86400000;
  }
  fail(key: string, input: string, now = Date.now()) {
    const previous = this.records.get(key);
    const count = previous?.inputFingerprint === input ? previous.consecutiveFailures : 0;
    this.records.set(key, {
      inputFingerprint: input,
      consecutiveFailures: count + 1,
      lastFailedAt: new Date(now).toISOString(),
    });
    this.dirty = true;
  }
}
export const generationFailures = new FailureStore();
