import { describe, expect, it } from 'vitest';
import { ConsultationStore } from '../src/store/consultation-store.js';
import { Consultation } from '../src/types/index.js';

describe('ConsultationStore.removeResolved', () => {
  it('keeps only the consultations no archived paper carries', () => {
    const store = new ConsultationStore();
    store.add({ id: 'resolved' } as Consultation);
    store.add({ id: 'unresolved' } as Consultation);

    expect(store.removeResolved((id) => id === 'resolved')).toBe(1);
    expect(store.getAll().map((item) => item.id)).toEqual(['unresolved']);
  });
});
