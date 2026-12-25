/**
 * Explicit network step: refresh `docs/stadtteile.geojson` from OpenStreetMap. Never
 * run by feed generation, which only lists the file. `--source <file>` rebuilds from a
 * saved Overpass answer without network access.
 */
import fs from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { createRetryingHttpClient } from './api/http-client.js';
import {
  buildDistrictBoundarySchema,
  DISTRICT_BOUNDARY_FILE_NAME,
  DISTRICT_BOUNDARY_SCHEMA_FILE_NAME,
} from './district-boundary-contract.js';
import { atomicWriteFile, canonicalStringify, docsPath } from './docs-files.js';
import {
  buildDistrictBoundaries,
  DISTRICT_BOUNDARY_QUERY,
  OsmBoundaryResponse,
} from './osm-district-boundaries.js';
import { OVERPASS_URL } from './osm-location-gazetteer.js';

const { values } = parseArgs({ options: { source: { type: 'string' } } });

async function fetchResponse(): Promise<OsmBoundaryResponse> {
  const client = createRetryingHttpClient({
    timeout: 150_000,
    maxContentLength: 20 * 1024 * 1024,
    headers: { 'User-Agent': 'district-boundary-refresh/1.0' },
  });
  const { data } = await client.get<OsmBoundaryResponse>(OVERPASS_URL, {
    params: { data: DISTRICT_BOUNDARY_QUERY },
  });
  return data;
}

const boundaries = buildDistrictBoundaries(
  values.source
    ? (JSON.parse(await fs.readFile(values.source, 'utf8')) as OsmBoundaryResponse)
    : await fetchResponse(),
);
await atomicWriteFile(
  docsPath(DISTRICT_BOUNDARY_SCHEMA_FILE_NAME),
  canonicalStringify(buildDistrictBoundarySchema()),
);
await atomicWriteFile(docsPath(DISTRICT_BOUNDARY_FILE_NAME), canonicalStringify(boundaries));
console.log(`${boundaries.features.length} Stadtteile written, OSM state ${boundaries.osmBase}.`);
