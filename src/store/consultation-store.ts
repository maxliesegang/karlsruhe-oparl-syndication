import { BaseStore } from './base-store.js';
import { Consultation } from '../types/index.js';

export class ConsultationStore extends BaseStore<Consultation> {
  readonly storageFileName = 'consultations.json';

  /**
   * Drops every consultation an archived paper already carries. This store only
   * caches the ones no paper resolves; a copy kept after its paper arrived is never
   * refreshed and goes stale next to the paper's own version.
   */
  removeResolved(isResolved: (consultationId: string) => boolean): number {
    const resolvedIds = [...this.itemsById.keys()].filter(isResolved);
    for (const id of resolvedIds) this.removeById(id);
    return resolvedIds.length;
  }
}

export const consultationStore = new ConsultationStore();
