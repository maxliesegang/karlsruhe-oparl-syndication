import { latestValidDate } from '../dates.js';
import type { OParlFile } from '../types/index.js';

// 34,041 archived attachments received this same administrative timestamp.
const BULK_UPDATE = Date.parse('2025-03-03T14:30:18+01:00');
export function documentTime(file: Pick<OParlFile, 'date' | 'modified' | 'created'>) {
  const modified = Date.parse(file.modified) === BULK_UPDATE ? undefined : file.modified;
  return latestValidDate(file.date || file.created, modified)?.getTime() ?? 0;
}
