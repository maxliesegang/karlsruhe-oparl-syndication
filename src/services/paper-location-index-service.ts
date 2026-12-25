import { atomicWriteFile, canonicalStringify, docsPath } from '../docs-files.js';
import { LocationGazetteer } from '../location-gazetteer.js';
import { logger } from '../logger.js';
import { createPaperLocationExtractor, LocationAttachment } from '../paper-locations.js';
import { stores } from '../store/index.js';
import { buildRecordFileNameIndex } from '../store/record-files.js';
import { Paper } from '../types/index.js';
import {
  LOCATION_SCHEMA_FILES,
  locationSchemas,
  PaperLocationArtifacts,
  PAPER_LOCATION_INDEX_FILE_NAME,
  PLACE_GEOMETRY_FILE_NAME,
  validateLocationArtifacts,
} from '../locations/contract.js';
import { PaperLocationSource } from '../locations/publication.js';
export * from '../locations/contract.js';
export * from '../locations/publication.js';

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
    return {
      paper,
      attachments,
      hasCachedJudgment: !!stores.paperLocationJudgments.getById(paper.id),
      extraction: extract(paper, attachments),
    };
  });
}

/** Canonical serialization: an unchanged archive writes byte-identical output. */
export async function writePaperLocationIndex({
  index,
  geometry,
}: PaperLocationArtifacts): Promise<void> {
  validateLocationArtifacts({ index, geometry });
  const schemas = locationSchemas();
  for (const [i, path] of LOCATION_SCHEMA_FILES.entries())
    await atomicWriteFile(docsPath(path), canonicalStringify(schemas[i]));
  // Geometry first: a viewer that finds a place in paper-orte.json can resolve it.
  await atomicWriteFile(docsPath(PLACE_GEOMETRY_FILE_NAME), canonicalStringify(geometry));
  await atomicWriteFile(docsPath(PAPER_LOCATION_INDEX_FILE_NAME), canonicalStringify(index));
  logger.info(
    `Location index: ${Object.keys(index.papers).length} paper(s), ${Object.keys(index.places).length} place(s).`,
  );
}
