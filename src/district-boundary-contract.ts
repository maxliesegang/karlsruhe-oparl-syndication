import { z } from 'zod';
import { listDistricts, SYNTHETIC_DISTRICT } from './karlsruhe-districts.js';
import { polygonCoordinatesSchema } from './locations/contract.js';
import { buildJsonSchema } from './published-schema.js';

export const DISTRICT_BOUNDARY_FILE_NAME = 'stadtteile.geojson';
export const DISTRICT_BOUNDARY_SCHEMA_FILE_NAME = 'schemas/stadtteile.schema.json';

/** Bump when the shape changes incompatibly. */
export const DISTRICT_BOUNDARY_VERSION = 1 as const;

export const districtBoundarySchema = z
  .object({
    type: z.literal('FeatureCollection'),
    version: z.literal(DISTRICT_BOUNDARY_VERSION),
    license: z.string().min(1),
    attribution: z.string().min(1).describe('Show this wherever the boundaries are used.'),
    // A pattern, not `format`: plain Ajv refuses to compile formats it has no plugin for.
    osmBase: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/)
      .describe('State of the OpenStreetMap data, UTC.'),
    features: z.array(
      z.object({
        type: z.literal('Feature'),
        id: z
          .string()
          .regex(/^\d{2}$/)
          .describe('Official number of the Stadtteil, stable across renames.'),
        properties: z.object({
          name: z.string().min(1).describe('Joins to the names in paper-stadtteile.json.'),
          wikidata: z.string().regex(/^Q\d+$/),
        }),
        geometry: z.discriminatedUnion('type', [
          z.object({ type: z.literal('Polygon'), coordinates: polygonCoordinatesSchema }),
          z.object({
            type: z.literal('MultiPolygon'),
            coordinates: z.array(polygonCoordinatesSchema).min(1),
          }),
        ]),
      }),
    ),
  })
  .meta({ title: 'Boundaries of the Karlsruhe Stadtteile' });

/**
 * Published as `docs/stadtteile.geojson` (RFC 7946). Holds the 27 official Stadtteile;
 * our collective name "Innenstadt" has no boundary of its own.
 */
export type DistrictBoundaries = z.infer<typeof districtBoundarySchema>;

export function buildDistrictBoundarySchema() {
  return buildJsonSchema(districtBoundarySchema);
}

/** Schema plus the rules it cannot express. Throws; call before writing. */
export function assertDistrictBoundaries(boundaries: DistrictBoundaries): void {
  districtBoundarySchema.parse(boundaries);
  const { features } = boundaries;
  if (new Set(features.map(({ id }) => id)).size !== features.length) {
    throw new Error('A Stadtteil number occurs twice');
  }
  const names = features.map(({ properties }) => properties.name).sort();
  const expected = listDistricts()
    .filter((name) => name !== SYNTHETIC_DISTRICT)
    .sort();
  if (names.join() !== expected.join()) {
    const missing = expected.filter((name) => !names.includes(name));
    const unknown = names.filter((name) => !(expected as string[]).includes(name));
    throw new Error(`Stadtteile differ; missing: ${missing.join()}; unknown: ${unknown.join()}`);
  }
  for (const { properties, geometry } of features) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const ring of polygons.flat()) {
      const last = ring[ring.length - 1];
      if (ring[0][0] !== last[0] || ring[0][1] !== last[1]) {
        throw new Error(`Unclosed boundary: ${properties.name}`);
      }
    }
  }
}
