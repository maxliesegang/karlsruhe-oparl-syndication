import fs from 'fs/promises';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import {
  assertDistrictBoundaries,
  buildDistrictBoundarySchema,
  DISTRICT_BOUNDARY_FILE_NAME,
  DISTRICT_BOUNDARY_SCHEMA_FILE_NAME,
  DistrictBoundaries,
} from '../src/district-boundary-contract.js';
import { canonicalStringify, docsPath } from '../src/docs-files.js';
import { listDistricts } from '../src/karlsruhe-districts.js';
import { Position } from '../src/location-gazetteer.js';
import {
  buildDistrictBoundaries,
  joinRings,
  OsmBoundaryResponse,
} from '../src/osm-district-boundaries.js';

const point = (lon: number, lat: number) => ({ lat, lon });
const way = (role: string, ...geometry: ReturnType<typeof point>[]) => ({
  type: 'way',
  role,
  geometry,
});
const response = (): OsmBoundaryResponse => ({
  osm3s: { timestamp_osm_base: '2026-12-25T00:00:00Z' },
  elements: listDistricts()
    .filter((name) => name !== 'Innenstadt')
    .map((name, index) => ({
      id: index,
      tags: {
        name,
        wikidata: `Q${index + 1}`,
        'de:Stadtteilnummer': String(index + 1).padStart(2, '0'),
      },
      // A clockwise square in two ways, the second stored against its direction.
      members: [
        way('outer', point(8, 49), point(8, 50), point(9, 50)),
        way('outer', point(8, 49), point(9, 49), point(9, 50)),
        { type: 'node', role: 'label' },
      ],
    })),
});
const committed = async (): Promise<DistrictBoundaries> =>
  JSON.parse(await fs.readFile(docsPath(DISTRICT_BOUNDARY_FILE_NAME), 'utf8'));

describe('district boundaries', () => {
  it('joins ways in any order and direction into a counterclockwise ring', () => {
    const [first] = buildDistrictBoundaries(response()).features;
    expect(first.id).toBe('01');
    expect(first.geometry).toEqual({
      type: 'Polygon',
      coordinates: [
        [
          [8, 49],
          [9, 49],
          [9, 50],
          [8, 50],
          [8, 49],
        ],
      ],
    });
  });

  it('keeps separate parts and refuses open boundaries', () => {
    const square = (x: number): Position[] => [
      [x, 0],
      [x + 1, 0],
      [x + 1, 1],
      [x, 0],
    ];
    expect(joinRings([square(0), square(5)])).toHaveLength(2);
    expect(() =>
      joinRings([
        [
          [0, 0],
          [1, 0],
        ],
        [
          [2, 0],
          [3, 0],
        ],
      ]),
    ).toThrow(/closed ring/);
  });

  it('refuses truncated answers, enclaves and missing Stadtteile', () => {
    expect(() => buildDistrictBoundaries({ ...response(), remark: 'timed out' })).toThrow(/timed/);
    const enclave = response();
    enclave.elements[0].members.push(way('inner', point(8.1, 49.1), point(8.2, 49.1)));
    expect(() => buildDistrictBoundaries(enclave)).toThrow(/inner boundary/);
    const incomplete = response();
    incomplete.elements.pop();
    expect(() => buildDistrictBoundaries(incomplete)).toThrow(/missing: Wolfartsweier/);
  });

  it('commits a valid file and the current schema', async () => {
    const boundaries = await committed();
    expect(() => assertDistrictBoundaries(boundaries)).not.toThrow();
    expect(new Ajv2020().validate(buildDistrictBoundarySchema(), boundaries)).toBe(true);
    expect(await fs.readFile(docsPath(DISTRICT_BOUNDARY_SCHEMA_FILE_NAME), 'utf8')).toBe(
      canonicalStringify(buildDistrictBoundarySchema()),
    );
  });
});
