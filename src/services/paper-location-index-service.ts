import { atomicWriteFile, canonicalStringify, docsPath, recordBasename } from '../docs-files.js';
import { GazetteerPlace, LocationGazetteer } from '../location-gazetteer.js';
import { logger } from '../logger.js';
import {
  createPaperLocationExtractor,
  ExtractedPaperLocation,
  isJudgeableLocation,
  LocationAttachment,
  PaperLocationExtraction,
} from '../paper-locations.js';
import { stores } from '../store/index.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { Paper, PaperLocationJudgment } from '../types/index.js';

export const PAPER_LOCATION_INDEX_FILE_NAME = 'paper-orte.json';
/** Bump on any shape **or rule** change, like the other paper indexes. */
export const PAPER_LOCATION_INDEX_VERSION = 1 as const;
const MAXIMUM_QUOTE_CHARACTERS = 240;

export interface PaperLocationSource {
  paper: Paper;
  attachments: LocationAttachment[];
  extraction: PaperLocationExtraction;
}

/**
 * Why a place is listed for a paper. `model`: a model judged it affected, from the
 * quotes the extractor found. `title`: the paper's own title names it — the only
 * evidence published for a paper no model has judged (older than 2026, or not yet
 * reached), because it is the one rule precise enough to stand alone.
 */
export type PaperLocationBasis = 'model' | 'title';

export interface PaperLocationEntry {
  place: string;
  basis: PaperLocationBasis;
  /** Whitespace-normalized excerpt around the strongest match. */
  quote: string;
  /** `file-contents/<file>.txt` basename of that excerpt; absent for title evidence. */
  file?: string;
}

export interface PaperLocationPlace {
  name: string;
  kind: GazetteerPlace['kind'];
  precision: NonNullable<GazetteerPlace['precision']>;
  geometry: GazetteerPlace['geometry'];
}

/**
 * Published as `docs/paper-orte.json`. Places are stored once and papers point at
 * them, so a street named by forty papers carries its geometry once. Keyed by
 * record basename like `paper-stadtteile.json`. The geometry is derived from
 * OpenStreetMap, so the file is under the ODbL and names its attribution.
 */
export interface PaperLocationIndex {
  version: typeof PAPER_LOCATION_INDEX_VERSION;
  license: string;
  attribution: string;
  places: Record<string, PaperLocationPlace>;
  papers: Record<string, PaperLocationEntry[]>;
}

/**
 * Text is current only when it was extracted from the file version the paper
 * now references, the rule the summaries apply. Minutes are filtered later by the
 * extractor, which records why a file was skipped.
 */
export function collectLocationAttachments(paper: Paper): LocationAttachment[] {
  return (paper.auxiliaryFile ?? []).map((file) => {
    const content = stores.fileContents.getById(file.id);
    const current =
      !!content?.extractedText &&
      !!content.lastModifiedExtractedDate &&
      content.lastModifiedExtractedDate === content.fileModified;
    return { file, text: current ? content.extractedText! : '', current };
  });
}

/** Extract every archived paper once; the judgments and the index share the result. */
export function buildPaperLocationSources(gazetteer: LocationGazetteer): PaperLocationSource[] {
  const papers = stores.papers.getAll();
  buildRecordFileNameIndex(
    'paper location index',
    papers.map(({ id }) => id),
  );
  const extract = createPaperLocationExtractor(gazetteer);
  return papers.map((paper) => {
    const attachments = collectLocationAttachments(paper);
    return { paper, attachments, extraction: extract(paper, attachments) };
  });
}

export function buildPaperLocationIndex(
  sources: PaperLocationSource[],
  judgments: ReadonlyMap<string, PaperLocationJudgment>,
  gazetteer: LocationGazetteer,
): PaperLocationIndex {
  const placesById = new Map(gazetteer.places.map((place) => [place.id, place]));
  const places: Record<string, PaperLocationPlace> = {};
  const papers: Record<string, PaperLocationEntry[]> = {};
  for (const { paper, extraction } of sources) {
    const judgment = judgments.get(paper.id);
    const published = extraction.locations.filter(
      judgment
        ? (location) => judgment.places[location.key] === 'affected'
        : (location) =>
            location.relevance === 'primary' &&
            location.evidence[0]?.source === 'title' &&
            isJudgeableLocation(location),
    );
    const entries = new Map<string, PaperLocationEntry>();
    for (const location of published)
      for (const placeId of location.placeIds) {
        const place = placesById.get(placeId);
        if (!place || entries.has(placeId)) continue;
        places[placeId] ??= {
          name: place.name,
          kind: place.kind,
          precision: place.precision ?? 'site',
          geometry: place.geometry,
        };
        entries.set(placeId, toEntry(placeId, location, judgment ? 'model' : 'title'));
      }
    if (entries.size)
      papers[recordBasename(paper.id)] = [...entries.values()].sort((a, b) =>
        a.place.localeCompare(b.place, 'en'),
      );
  }
  const source = Object.values(gazetteer.sources)[0];
  return {
    version: PAPER_LOCATION_INDEX_VERSION,
    license: source?.license ?? '',
    attribution: source?.attribution ?? '',
    places,
    papers,
  };
}

function toEntry(
  place: string,
  location: ExtractedPaperLocation,
  basis: PaperLocationBasis,
): PaperLocationEntry {
  const evidence = location.evidence[0];
  // The serialized quote is a wide window; centre a shorter one on the match.
  const offset = Math.max(0, evidence.quote.indexOf(evidence.text));
  const quote = evidence.quote
    .slice(Math.max(0, offset - 100), offset + evidence.text.length + 120)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAXIMUM_QUOTE_CHARACTERS);
  return {
    place,
    basis,
    quote,
    ...(evidence.fileId ? { file: recordBasename(evidence.fileId) } : {}),
  };
}

/** Canonical serialization: an unchanged archive writes byte-identical output. */
export async function writePaperLocationIndex(index: PaperLocationIndex): Promise<void> {
  await atomicWriteFile(docsPath(PAPER_LOCATION_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Location index: ${Object.keys(index.papers).length} paper(s), ${Object.keys(index.places).length} place(s).`,
  );
}
