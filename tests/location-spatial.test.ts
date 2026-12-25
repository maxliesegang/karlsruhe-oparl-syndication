import { describe, expect, it } from 'vitest';
import { parseJudgment } from '../src/services/llm/opencode-paper-location-judge.js';
import { mapUnits, SpatialUnit } from '../src/locations/spatial.js';
import { geometrySchema, validateLocationArtifacts } from '../src/locations/contract.js';

const segment: SpatialUnit = {
  form: 'segment',
  targets: ['O1'],
  endpoints: ['O2'],
  boundaries: [],
  locators: [],
};
const ids = new Set(['O1', 'O2']);
const places = [
  { id: 'O1', role: 'affected' },
  { id: 'O2', role: 'context' },
];
describe('spatial judgments', () => {
  it('keeps intersections together even if one candidate expands to multiple catalogue IDs', () => {
    const units = mapUnits([segment], (id) =>
      id === 'O1' ? ['street/1', 'street/2'] : ['street/3'],
    );
    expect(units).toEqual([
      { ...segment, targets: ['street/1', 'street/2'], endpoints: ['street/3'] },
    ]);
  });
  it('rejects invented references, missing candidates and contradictory roles', () => {
    expect(parseJudgment({ places, units: [segment] }, ids).units).toEqual([segment]);
    for (const broken of [
      { ...segment, targets: ['O2'] },
      { ...segment, targets: [] },
      { ...segment, locators: ['O2'] },
      { ...segment, endpoints: ['O3'] },
    ]) {
      expect(() => parseJudgment({ places, units: [broken] }, ids)).toThrow();
    }
    expect(() => parseJudgment({ places: places.slice(0, 1), units: [] }, ids)).toThrow();
    expect(() =>
      parseJudgment({ places: [...places, ...places], units: [segment] }, ids),
    ).toThrow();
  });
  it('supports multi-point features and non-nested collections and checks every polygon ring', () => {
    const metadata = { version: 4 as const, license: 'ODbL', attribution: 'OSM' };
    const properties = { name: 'Station', kind: 'transit', precision: 'site' } as const;
    const multi = {
      type: 'MultiPoint',
      coordinates: [
        [8, 49],
        [8.1, 49],
      ],
    };
    const polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [8, 49],
          [8.1, 49],
          [8, 49.1],
          [8, 50],
        ],
      ],
    };
    const geometry = geometrySchema.parse({
      ...metadata,
      type: 'FeatureCollection',
      features: [
        {
          id: 'a',
          properties,
          type: 'Feature',
          geometry: { type: 'GeometryCollection', geometries: [multi, polygon] },
        },
      ],
    });
    expect(() =>
      validateLocationArtifacts({
        index: {
          ...metadata,
          classifierVersion: 8,
          places: { a: properties },
          papers: { 1: [{ basis: 'title', place: 'a', quote: 'Station' }] },
          coverage: { 1: { status: 'title-only' } },
        },
        geometry,
      }),
    ).toThrow('Unclosed polygon');
  });
});
