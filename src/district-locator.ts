import type { DistrictBoundaries } from './district-boundary-contract.js';
import type { KarlsruheDistrict } from './karlsruhe-districts.js';
import type { Position } from './location-gazetteer.js';

/** Even-odd rule; a point on a shared border falls to one side or the other. */
function isInsideRing([x, y]: readonly number[], ring: readonly (readonly number[])[]): boolean {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [x1, y1] = ring[index];
    const [x2, y2] = ring[previous];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

/** Returns the Stadtteil a point lies in, or undefined outside the city limits. */
export function createDistrictLocator(
  boundaries: DistrictBoundaries,
): (position: Position) => KarlsruheDistrict | undefined {
  const districts = boundaries.features.map(({ properties, geometry }) => ({
    // assertDistrictBoundaries holds these names equal to the registry.
    name: properties.name as KarlsruheDistrict,
    polygons: geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates,
  }));
  return (position) =>
    districts.find(({ polygons }) =>
      polygons.some(
        ([exterior, ...holes]) =>
          isInsideRing(position, exterior) && !holes.some((hole) => isInsideRing(position, hole)),
      ),
    )?.name;
}
