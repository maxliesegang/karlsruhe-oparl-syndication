import { describe, expect, it } from 'vitest';
import type { DistrictBoundaries } from '../src/district-boundary-contract.js';
import { createDistrictLocator } from '../src/district-locator.js';
import { listDistricts } from '../src/karlsruhe-districts.js';
import type { PaperLocationArtifacts } from '../src/locations/contract.js';
import type { PaperDistrictIndex } from '../src/paper-district-contract.js';
import {
  addLocatedDistricts,
  readDistrictBoundaries,
} from '../src/services/paper-district-index-service.js';

const square = (x: number, y: number) => [
  [x, y],
  [x + 1, y],
  [x + 1, y + 1],
  [x, y + 1],
  [x, y],
];
const feature = (id: string, name: string, coordinates: number[][][]) => ({
  type: 'Feature',
  id,
  properties: { name, wikidata: 'Q1' },
  geometry: { type: 'Polygon', coordinates },
});
const boundaries = {
  license: 'ODbL-1.0',
  attribution: '© OpenStreetMap contributors',
  features: [feature('01', 'Durlach', [square(0, 0)]), feature('02', 'Oststadt', [square(1, 0)])],
} as unknown as DistrictBoundaries;

const places = {
  hall: ['site', { type: 'Point', coordinates: [0.5, 0.5] }],
  school: ['site', { type: 'Point', coordinates: [0.2, 0.2] }],
  address: ['address', { type: 'Point', coordinates: [1.5, 0.5] }],
  area: ['representative', { type: 'Point', coordinates: [1.5, 0.5] }],
  street: [
    'extent',
    {
      type: 'LineString',
      coordinates: [
        [0.5, 0.5],
        [1.5, 0.5],
      ],
    },
  ],
  outside: ['site', { type: 'Point', coordinates: [5, 5] }],
} as const;
const locations = (papers: Record<string, Array<keyof typeof places>>) =>
  ({
    index: {
      papers: Object.fromEntries(
        Object.entries(papers).map(([id, ids]) => [id, ids.map((place) => ({ place }))]),
      ),
    },
    geometry: {
      features: Object.entries(places).map(([id, [precision, geometry]]) => ({
        id,
        properties: { precision },
        geometry,
      })),
    },
  }) as unknown as PaperLocationArtifacts;

const index: PaperDistrictIndex = {
  version: 5,
  classifierVersion: 5,
  districts: listDistricts(),
  papers: { '1': { primary: ['Durlach'] }, '2': { mentioned: ['Neureut'] } },
};

describe('districts by location', () => {
  it('adds them beside the text evidence, once each, without touching the input', () => {
    const before = structuredClone(index);
    const result = addLocatedDistricts(
      index,
      locations({ '1': ['hall', 'school'], '3': ['address', 'hall'] }),
      boundaries,
    );
    expect(result.papers).toEqual({
      '1': { primary: ['Durlach'], located: ['Durlach'] },
      '2': { mentioned: ['Neureut'] },
      '3': { located: listDistricts().filter((name) => ['Durlach', 'Oststadt'].includes(name)) },
    });
    expect(result.locatedSource).toEqual({
      license: 'ODbL-1.0',
      attribution: '© OpenStreetMap contributors',
    });
    expect(index).toEqual(before);
  });

  it('leaves out streets, areas with one representative point and places outside the city', () => {
    const papers = locations({ '3': ['street', 'area', 'outside'] });
    expect(addLocatedDistricts(index, papers, boundaries).papers).toEqual(index.papers);
  });

  it('places known sites in the published boundaries', async () => {
    const locate = createDistrictLocator(await readDistrictBoundaries());
    // Town hall on the Marktplatz, Karlsburg in Durlach, and Pforzheim.
    expect(locate([8.40435, 49.00915])).toMatch(/^Innenstadt-/);
    expect(locate([8.47, 48.9985])).toBe('Durlach');
    expect(locate([8.7, 48.89])).toBeUndefined();
  });
});
