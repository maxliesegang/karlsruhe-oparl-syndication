import { mapUnits, checkedUnits } from './spatial.js';
import { recordBasename } from '../docs-files.js';
import { findPage } from '../document-pages.js';
import { LocationGazetteer } from '../location-gazetteer.js';
import {
  ExtractedPaperLocation,
  LocationAttachment,
  LOCATION_EXTRACTION_VERSION,
  LOCATION_QUOTE_PREFIX,
  PaperLocationExtraction,
} from '../paper-locations.js';
import { Paper, PaperLocationJudgment } from '../types/index.js';
import {
  geometrySchema,
  PAPER_LOCATION_INDEX_VERSION,
  PaperLocationArtifacts,
  PaperLocationEntry,
  PaperLocationIndex,
} from './contract.js';
import { selectLocationCandidates } from './selection.js';

export interface PaperLocationSource {
  paper: Paper;
  attachments: LocationAttachment[];
  extraction: PaperLocationExtraction;
  hasCachedJudgment?: boolean;
}

/** Pure projection. Only the judgment service decides whether a cache entry is current. */
export function buildPaperLocationIndex(
  sources: PaperLocationSource[],
  judgments: ReadonlyMap<string, PaperLocationJudgment>,
  gazetteer: LocationGazetteer,
): PaperLocationArtifacts {
  const catalogue = new Map(gazetteer.places.map((place) => [place.id, place]));
  const places: PaperLocationIndex['places'] = {};
  const papers: PaperLocationIndex['papers'] = {};
  const coverage: PaperLocationIndex['coverage'] = {};
  const spatial: NonNullable<PaperLocationIndex['spatial']> = {};
  function includePlace(placeId: string) {
    const place = catalogue.get(placeId);
    if (!place) throw new Error('Unknown location: ' + placeId);
    places[placeId] ??= {
      name: place.name,
      kind: place.kind,
      precision: place.precision ?? 'site',
    };
  }
  for (const { paper, extraction, attachments, hasCachedJudgment } of sources) {
    const id = recordBasename(paper.id);
    const judgment = judgments.get(paper.id);
    const { eligible, candidates, truncated } = selectLocationCandidates(extraction.locations);
    const status = !eligible.length
      ? 'no-candidates'
      : !candidates.length
        ? 'title-only'
        : judgment
          ? 'judged'
          : hasCachedJudgment
            ? 'stale'
            : 'pending';
    coverage[id] = { status, ...(truncated ? { truncated: true } : {}) };
    const published = judgment
      ? candidates.filter(
          (location) =>
            judgment.places[location.key] === 'affected' && hasStationEvidence(location),
        )
      : eligible.filter(isPublishableTitle);
    const entries = new Map<string, PaperLocationEntry>();
    for (const location of published)
      for (const placeId of location.placeIds) {
        if (entries.has(placeId)) continue;
        includePlace(placeId);
        entries.set(placeId, toEntry(placeId, location, judgment ? 'model' : 'title', attachments));
      }
    if (judgment?.units && checkedUnits(judgment.units, judgment.places)) {
      const byKey = new Map(candidates.map((location) => [location.key, location]));
      const units = mapUnits(judgment.units, (key) => {
        const match = byKey.get(key);
        if (!match) return [];
        // Never turn a neighbourhood used as a locator into a station marker.
        if (judgment.places[key] === 'context' && !hasStationEvidence(match)) return [];
        return match.placeIds;
      });
      const referenceIds = new Set(
        units.flatMap((unit) => [...unit.boundaries, ...unit.endpoints, ...unit.locators]),
      );
      // Two different candidate keys can collapse onto the same catalogue ID.
      // Keep the affected links, but omit a contradictory spatial interpretation.
      const roles: Record<string, 'affected' | 'context'> = {};
      for (const id of referenceIds) roles[id] = 'context';
      for (const id of entries.keys()) roles[id] = 'affected';
      if (checkedUnits(units, roles)) {
        const references = [...referenceIds].sort().map((place) => {
          includePlace(place);
          const location = candidates.find(
            (c) => c.placeIds.includes(place) && judgment.places[c.key] === 'context',
          )!;
          return { place, ...excerpt(location, attachments) };
        });
        spatial[id] = { units, references };
      }
    }
    if (entries.size)
      papers[id] = [...entries.values()].sort((a, b) => a.place.localeCompare(b.place, 'en'));
  }
  const source = gazetteer.sources.osm ?? Object.values(gazetteer.sources)[0];
  const metadata = {
    version: PAPER_LOCATION_INDEX_VERSION,
    license: source?.license ?? '',
    attribution: source?.attribution ?? '',
  } as const;
  const features = Object.keys(places)
    .sort()
    .map((id) => ({
      type: 'Feature',
      id,
      properties: places[id],
      geometry: catalogue.get(id)!.geometry,
    }));
  return {
    index: {
      ...metadata,
      classifierVersion: LOCATION_EXTRACTION_VERSION,
      places,
      papers,
      coverage,
      spatial,
    },
    geometry: geometrySchema.parse({ ...metadata, type: 'FeatureCollection', features }),
  };
}

// Dammerstock and Maxau also name neighbourhoods. A bare title match must
// not pin a housing proposal or Hofgut Maxau to the station of the same name. The
// same holds after a judgment: `Deponie Karlsruhe West` is affected, the station is not.
function isPublishableTitle(location: ExtractedPaperLocation) {
  const first = location.evidence[0];
  if (location.relevance !== 'primary' || first?.source !== 'title') return false;
  return hasStationEvidence(location);
}

function hasStationEvidence(location: ExtractedPaperLocation) {
  if (location.kind !== 'transit') return true;
  const first = location.evidence[0];
  const offset = Math.min(first.start, LOCATION_QUOTE_PREFIX);
  return /bahnhof|haltestelle|haltepunkt|bahnsteig|station\b|\bhbf\b/iu.test(
    first.quote.slice(Math.max(0, offset - 35), offset + first.text.length + 35),
  );
}

function toEntry(
  place: string,
  location: ExtractedPaperLocation,
  basis: PaperLocationEntry['basis'],
  attachments: LocationAttachment[],
): PaperLocationEntry {
  return { place, basis, ...excerpt(location, attachments) };
}

function excerpt(location: ExtractedPaperLocation, attachments: LocationAttachment[]) {
  const evidence = location.evidence[0];
  // The extractor keeps at most 150 characters before the actual match. Using
  // its raw offset avoids selecting an earlier occurrence of the same words.
  const offset = Math.min(evidence.start, LOCATION_QUOTE_PREFIX);
  const quote = evidence.quote
    .slice(Math.max(0, offset - 100), offset + evidence.text.length + 120)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  const text = evidence.fileId && attachments.find((a) => a.file.id === evidence.fileId)?.text;
  const page = text ? findPage(text, evidence.start) : undefined;
  return {
    quote,
    ...(evidence.fileId ? { file: recordBasename(evidence.fileId) } : {}),
    ...(page ? { page } : {}),
  };
}
