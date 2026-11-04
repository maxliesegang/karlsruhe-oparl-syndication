/**
 * Explicit network step: refresh `data/location-gazetteer.json.gz` from OpenStreetMap.
 * Never run by feed generation. `--source <file>` saves the raw Overpass answer, or
 * rebuilds from a saved one without network access.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createRetryingHttpClient } from './api/http-client.js';
import { delay } from './async.js';
import { canonicalStringify } from './docs-files.js';
import { LOCATION_GAZETTEER_PATH } from './location-gazetteer.js';
import {
  buildOsmLocationGazetteer,
  OsmElement,
  OsmLocationSnapshot,
  OVERPASS_QUERIES,
  OVERPASS_URL,
} from './osm-location-gazetteer.js';

const { values } = parseArgs({
  options: {
    output: { type: 'string', default: LOCATION_GAZETTEER_PATH },
    source: { type: 'string' },
  },
});

/** Below these counts a query answered, but not for the whole city. */
const MINIMUM_ELEMENTS: Record<keyof typeof OVERPASS_QUERIES, number> = {
  streets: 8000,
  addresses: 40000,
  pois: 2000,
};

async function fetchSnapshot(): Promise<OsmLocationSnapshot> {
  // GET rather than POST: the shared retry policy only retries idempotent requests.
  const client = createRetryingHttpClient({
    timeout: 400_000,
    maxContentLength: 200 * 1024 * 1024,
    headers: { 'User-Agent': 'karlsruhe-oparl-syndication/location-gazetteer' },
  });
  const snapshot: Partial<OsmLocationSnapshot> = {
    retrievedOn: new Date().toISOString().slice(0, 10),
    osmBase: {} as OsmLocationSnapshot['osmBase'],
  };
  for (const [name, query] of Object.entries(OVERPASS_QUERIES) as Array<
    [keyof typeof OVERPASS_QUERIES, string]
  >) {
    const { data } = await client.get<{
      elements: OsmElement[];
      remark?: string;
      osm3s: { timestamp_osm_base: string };
    }>(OVERPASS_URL, { params: { data: `[out:json][timeout:300];${query}` } });
    // Overpass reports a timeout or memory limit as a `remark` on an HTTP 200 with
    // whatever it had gathered so far — a truncated catalogue that looks complete.
    if (data.remark) throw new Error(`Overpass ${name}: ${data.remark}`);
    if (data.elements.length < MINIMUM_ELEMENTS[name])
      throw new Error(`Overpass ${name}: only ${data.elements.length} elements.`);
    snapshot[name] = data.elements;
    snapshot.osmBase![name] = data.osm3s.timestamp_osm_base;
    console.log(`OSM ${name}: ${data.elements.length} elements`);
    await delay(5000);
  }
  return snapshot as OsmLocationSnapshot;
}

let snapshot: OsmLocationSnapshot;
const source = values.source ? path.resolve(values.source) : undefined;
const saved = source && (await fs.stat(source).catch(() => undefined));
if (source && saved) {
  const bytes = await fs.readFile(source);
  snapshot = JSON.parse(
    (source.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString('utf8'),
  ) as OsmLocationSnapshot;
} else {
  snapshot = await fetchSnapshot();
  if (source) {
    await fs.mkdir(path.dirname(source), { recursive: true });
    await fs.writeFile(source, gzipSync(canonicalStringify(snapshot)));
  }
}
const gazetteer = buildOsmLocationGazetteer(snapshot);
const output = path.resolve(values.output!);
await fs.mkdir(path.dirname(output), { recursive: true });
const temporaryPath = `${output}.${process.pid}.tmp`;
await fs.writeFile(temporaryPath, gzipSync(canonicalStringify(gazetteer)));
await fs.rename(temporaryPath, output);
console.log(`${gazetteer.places.length} places written to ${output}.`);
