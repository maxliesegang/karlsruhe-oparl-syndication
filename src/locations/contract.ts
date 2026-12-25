import { checkedUnits, unitSchema } from './spatial.js';
import { z } from 'zod';
import { buildJsonSchema, recordIdSchema as recordId } from '../published-schema.js';

export const PAPER_LOCATION_INDEX_FILE_NAME = 'paper-orte.json';
export const PLACE_GEOMETRY_FILE_NAME = 'orte.geojson';
export const PAPER_LOCATION_INDEX_VERSION = 4;
export const LOCATION_SCHEMA_FILES = [
  'schemas/paper-orte.schema.json',
  'schemas/orte.schema.json',
] as const;

const text = z.string().min(1);
const metadata = {
  version: z.literal(PAPER_LOCATION_INDEX_VERSION),
  license: text,
  attribution: text,
};
const properties = z.object({
  name: text,
  kind: z.enum([
    'street',
    'square',
    'school',
    'place',
    'building',
    'park',
    'transit',
    'water',
    'address',
  ]),
  precision: z.enum(['address', 'site', 'representative', 'extent']),
});
const entry = z.object({
  place: text,
  basis: z.enum(['model', 'title']),
  quote: text.max(240),
  file: recordId.optional(),
  page: z.int().positive().optional(),
});
const coverage = z.object({
  status: z.enum(['no-candidates', 'title-only', 'pending', 'stale', 'judged']),
  truncated: z.literal(true).optional(),
});
export const indexSchema = z.object({
  ...metadata,
  classifierVersion: z.int().positive(),
  places: z.record(text, properties),
  papers: z.record(recordId, z.array(entry).min(1)),
  coverage: z.record(recordId, coverage),
  // Only for papers with a spatial judgment. A boundary is never a target by implication.
  spatial: z
    .record(
      recordId,
      z.object({ units: z.array(unitSchema), references: z.array(entry.omit({ basis: true })) }),
    )
    .optional(),
});

// GeoJSON subset emitted by the catalogue. Explicit tuple bounds also constrain
// JSON Schema consumers: prefixItems alone permits missing and extra coordinates.
const position = z
  .tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])
  .meta({ minItems: 2, maxItems: 2 });
const line = z.array(position).min(2);
export const polygonCoordinatesSchema = z.array(z.array(position).min(4)).min(1);
const simpleGeometry = z.discriminatedUnion('type', [
  z.object({ type: z.literal('MultiPoint'), coordinates: z.array(position).min(1) }),
  z.object({ type: z.literal('Point'), coordinates: position }),
  z.object({ type: z.literal('LineString'), coordinates: line }),
  z.object({ type: z.literal('MultiLineString'), coordinates: z.array(line).min(1) }),
  z.object({ type: z.literal('Polygon'), coordinates: polygonCoordinatesSchema }),
  z.object({
    type: z.literal('MultiPolygon'),
    coordinates: z.array(polygonCoordinatesSchema).min(1),
  }),
]);
const geometry = z.union([
  simpleGeometry,
  z.object({ type: z.literal('GeometryCollection'), geometries: z.array(simpleGeometry).min(1) }),
]);
export const geometrySchema = z.object({
  ...metadata,
  type: z.literal('FeatureCollection'),
  features: z.array(z.object({ type: z.literal('Feature'), id: text, properties, geometry })),
});
export type PaperLocationIndex = z.infer<typeof indexSchema>;
export type PaperLocationEntry = z.infer<typeof entry>;
export type PaperLocationBasis = PaperLocationEntry['basis'];
export type PaperLocationPlace = z.infer<typeof properties>;
export type PlaceGeometryIndex = z.infer<typeof geometrySchema>;
export interface PaperLocationArtifacts {
  index: PaperLocationIndex;
  geometry: PlaceGeometryIndex;
}

export function locationSchemas() {
  return [indexSchema, geometrySchema].map(buildJsonSchema);
}

/** Cross-file constraints JSON Schema cannot express. Validate before any write. */
export function validateLocationArtifacts({ index, geometry }: PaperLocationArtifacts) {
  indexSchema.parse(index);
  geometrySchema.parse(geometry);
  if (index.license !== geometry.license || index.attribution !== geometry.attribution)
    throw new Error('Location attribution mismatch');
  const ids = new Set<string>();
  for (const feature of geometry.features) {
    const place = index.places[feature.id];
    const { name, precision, kind } = feature.properties;
    if (
      ids.has(feature.id) ||
      !place ||
      place.name !== name ||
      place.kind !== kind ||
      place.precision !== precision
    )
      throw new Error('Invalid location feature: ' + feature.id);
    ids.add(feature.id);
    for (const g of feature.geometry.type === 'GeometryCollection'
      ? feature.geometry.geometries
      : [feature.geometry]) {
      const polygons =
        g.type === 'MultiPolygon' ? g.coordinates : g.type === 'Polygon' ? [g.coordinates] : [];
      for (const rings of polygons)
        for (const ring of rings) {
          const last = ring[ring.length - 1];
          if (ring[0][0] !== last[0] || ring[0][1] !== last[1])
            throw new Error('Unclosed polygon: ' + feature.id);
        }
    }
  }
  const referenced = new Set<string>();
  for (const [id, scope] of Object.entries(index.spatial ?? {})) {
    const roles: Record<string, 'affected' | 'context'> = {};
    for (const entry of index.papers[id] ?? []) roles[entry.place] = 'affected';
    const used = new Set(
      scope.units.flatMap((u) => [...u.boundaries, ...u.endpoints, ...u.locators]),
    );
    for (const ref of scope.references) {
      if (
        !ids.has(ref.place) ||
        roles[ref.place] ||
        !used.has(ref.place) ||
        (ref.page && !ref.file)
      )
        throw new Error('Invalid spatial reference: ' + id);
      roles[ref.place] = 'context';
      referenced.add(ref.place);
    }
    if (index.coverage[id]?.status !== 'judged' || !checkedUnits(scope.units, roles))
      throw new Error('Invalid spatial grouping: ' + id);
  }
  for (const [id, entries] of Object.entries(index.papers)) {
    const status = index.coverage[id]?.status;
    const seen = new Set<string>();
    for (const entry of entries) {
      if (
        !status ||
        status === 'no-candidates' ||
        (status === 'judged') !== (entry.basis === 'model') ||
        !ids.has(entry.place) ||
        seen.has(entry.place) ||
        (entry.page && !entry.file)
      )
        throw new Error('Invalid paper location: ' + id + ' / ' + entry.place);
      seen.add(entry.place);
      referenced.add(entry.place);
    }
  }
  if (ids.size !== Object.keys(index.places).length || ids.size !== referenced.size)
    throw new Error('Location sets differ');
}
