import {
  assertDistrictBoundaries,
  DISTRICT_BOUNDARY_VERSION,
  DistrictBoundaries,
} from './district-boundary-contract.js';
import { Position } from './location-gazetteer.js';
import { CITY_AREA } from './osm-location-gazetteer.js';

/** Stadtteile are level 9 (with an Ortschaftsrat) or 10; only they carry a Stadtteilnummer. */
export const DISTRICT_BOUNDARY_QUERY =
  `[out:json][timeout:120];${CITY_AREA}` +
  'relation["boundary"="administrative"]["de:Stadtteilnummer"](area.city);out geom;';

interface OsmPoint {
  lat: number;
  lon: number;
}
export interface OsmBoundaryRelation {
  id: number;
  tags: Record<string, string>;
  members: Array<{ type: string; role: string; geometry?: OsmPoint[] }>;
}
export interface OsmBoundaryResponse {
  /** Set when Overpass hit a limit and the answer is truncated despite HTTP 200. */
  remark?: string;
  osm3s: { timestamp_osm_base: string };
  elements: OsmBoundaryRelation[];
}

/** About 10 cm. Neighbours share their nodes, so rounding opens no gaps. */
const toPosition = ({ lat, lon }: OsmPoint): Position => [
  Number(lon.toFixed(6)),
  Number(lat.toFixed(6)),
];
const isSame = (a: Position, b: Position): boolean => a[0] === b[0] && a[1] === b[1];

/** Joins boundary ways, stored in any order and direction, into closed rings. */
export function joinRings(ways: readonly Position[][]): Position[][] {
  const open = ways.map((way) => [...way]);
  const rings: Position[][] = [];
  for (let ring = open.shift(); ring; ring = open.shift()) {
    while (!isSame(ring[0], ring[ring.length - 1])) {
      const end = ring[ring.length - 1];
      const index = open.findIndex(
        (way) => isSame(way[0], end) || isSame(way[way.length - 1], end),
      );
      if (index < 0) throw new Error('Boundary ways do not form a closed ring');
      const [next] = open.splice(index, 1);
      if (!isSame(next[0], end)) next.reverse();
      ring.push(...next.slice(1));
    }
    rings.push(ring);
  }
  return rings;
}

/** RFC 7946: exterior rings run counterclockwise. */
function toCounterclockwise(ring: Position[]): Position[] {
  let doubledArea = 0;
  for (let index = 1; index < ring.length; index++) {
    const [[x1, y1], [x2, y2]] = [ring[index - 1], ring[index]];
    doubledArea += x1 * y2 - x2 * y1;
  }
  return doubledArea < 0 ? [...ring].reverse() : ring;
}

export function buildDistrictBoundaries(response: OsmBoundaryResponse): DistrictBoundaries {
  if (response.remark) throw new Error(`Overpass: ${response.remark}`);
  const features = response.elements.map(({ tags, members }) => {
    const ways = members.filter(({ type }) => type === 'way');
    // No Stadtteil has an enclave today. Dropping one silently would misplace addresses.
    if (ways.some(({ role }) => role === 'inner')) {
      throw new Error(`${tags.name} has an inner boundary, which is not supported`);
    }
    const polygons = joinRings(ways.map(({ geometry = [] }) => geometry.map(toPosition))).map(
      (ring) => [toCounterclockwise(ring)],
    );
    return {
      type: 'Feature' as const,
      id: tags['de:Stadtteilnummer'],
      properties: { name: tags.name, wikidata: tags.wikidata },
      geometry:
        polygons.length === 1
          ? { type: 'Polygon' as const, coordinates: polygons[0] }
          : { type: 'MultiPolygon' as const, coordinates: polygons },
    };
  });
  const boundaries: DistrictBoundaries = {
    type: 'FeatureCollection',
    version: DISTRICT_BOUNDARY_VERSION,
    license: 'ODbL-1.0',
    attribution: '© OpenStreetMap contributors',
    osmBase: response.osm3s.timestamp_osm_base,
    features: features.sort((a, b) => a.id.localeCompare(b.id)),
  };
  assertDistrictBoundaries(boundaries);
  return boundaries;
}
