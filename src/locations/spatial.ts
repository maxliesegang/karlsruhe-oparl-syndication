import { z } from 'zod';
import type { PlaceRole } from '../types/index.js';

// References move through three namespaces: model IDs, cache keys, published place IDs.
export const unitSchema = z.object({
  form: z.enum(['site', 'segment', 'area', 'district', 'citywide', 'unknown']),
  targets: z.array(z.string().min(1)),
  boundaries: z.array(z.string().min(1)),
  endpoints: z.array(z.string().min(1)),
  locators: z.array(z.string().min(1)),
});
export type SpatialUnit = z.infer<typeof unitSchema>;
export const referenceRoles = ['targets', 'boundaries', 'endpoints', 'locators'] as const;

export function mapUnits(units: SpatialUnit[], resolve: (id: string) => string[]): SpatialUnit[] {
  return units.map((unit) => {
    const mapped = { ...unit };
    for (const key of referenceRoles) mapped[key] = [...new Set(unit[key].flatMap(resolve))].sort();
    return mapped;
  });
}

export function checkedUnits(units: SpatialUnit[], roles: Record<string, PlaceRole>) {
  const affected = new Set(Object.keys(roles).filter((id) => roles[id] === 'affected'));
  for (const unit of units) {
    const seen = new Set<string>();
    for (const key of referenceRoles)
      for (const id of unit[key]) {
        if (seen.has(id) || roles[id] !== (key === 'targets' ? 'affected' : 'context'))
          return undefined;
        if (key === 'targets') affected.delete(id);
        seen.add(id);
      }
    if (!seen.size || (unit.form === 'site' && !unit.targets.length)) return undefined;
  }
  return affected.size ? undefined : units;
}
