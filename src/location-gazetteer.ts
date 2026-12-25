import fs from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

/**
 * The place catalogue the location index resolves names against. Committed as a
 * derived file rather than fetched per run: the scheduled pipeline stays offline,
 * and the catalogue changes only when someone runs `npm run locations:gazetteer`.
 */
export const LOCATION_GAZETTEER_PATH = path.resolve('data', 'location-gazetteer.json.gz');

export type LocationKind =
  'street' | 'square' | 'school' | 'place' | 'building' | 'park' | 'transit' | 'water' | 'address';
export type Position = [number, number];
interface SimpleGeometry {
  type: 'Point' | 'MultiPoint' | 'LineString' | 'MultiLineString' | 'Polygon' | 'MultiPolygon';
  coordinates: Position | Position[] | Position[][] | Position[][][];
}
export type LocationGeometry =
  SimpleGeometry | { type: 'GeometryCollection'; geometries: SimpleGeometry[] };
export interface GazetteerPlace {
  id: string;
  name: string;
  aliases?: string[];
  kind: LocationKind;
  source: string;
  geometry: LocationGeometry;
  /**
   * What the geometry stands for. `address`/`site`: a point at the thing itself.
   * `extent`: a line or area covering the named feature (a street, a river).
   * `representative`: one point for something larger, never an affected spot.
   */
  precision?: 'address' | 'site' | 'representative' | 'extent';
  address?: { street: string; houseNumber: string };
  sourceIds?: string[];
}
export interface LocationGazetteer {
  version: 1 | 2 | 3;
  sources: Record<
    string,
    { url: string; license: string; attribution: string; note: string; sha256: string }
  >;
  places: GazetteerPlace[];
}

export async function readLocationGazetteer(
  filePath = LOCATION_GAZETTEER_PATH,
): Promise<LocationGazetteer> {
  const bytes = await fs.readFile(filePath);
  return JSON.parse(
    (filePath.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString('utf8'),
  ) as LocationGazetteer;
}
