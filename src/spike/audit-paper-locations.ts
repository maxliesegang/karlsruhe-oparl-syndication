/**
 * Offline audit of the location index (`docs/paper-orte.json`).
 *
 *   npm run audit:locations                       statistics + precision from the labelled review
 *   npm run audit:locations -- --write-review     write the review sample (never overwrites without --force)
 *   npm run audit:locations -- --judge 50         judge up to 50 papers first (spends LLM budget);
 *                                                 with --write-review, the review sample itself
 *
 * Review labels, one per candidate line: `a` affected, `c` context only, `n` not this
 * place / wrong match. Under each paper, list affected sites the extractor missed on
 * the `Fehlend:` line, separated by `;`.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { config } from '../config.js';
import { canonicalStringify, recordBasename } from '../docs-files.js';
import { readLocationGazetteer } from '../location-gazetteer.js';
import { isJudgeableLocation } from '../paper-locations.js';
import {
  buildPaperLocationIndex,
  buildPaperLocationSources,
} from '../services/paper-location-index-service.js';
import { updatePaperLocationJudgments } from '../services/paper-location-judgment-service.js';
import { stores } from '../store/index.js';

const REVIEW_PATH = 'src/spike/fixtures/location-review.md';
const REVIEW_SAMPLE_SIZE = 50;

const { values } = parseArgs({
  options: {
    judge: { type: 'string' },
    'write-review': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
  },
});

config.extractPdfText = false;
await stores.loadFromDisk();
const gazetteer = await readLocationGazetteer();
const started = Date.now();
const sources = buildPaperLocationSources(gazetteer);
console.log(`Extracted ${sources.length} papers in ${Date.now() - started} ms.`);

// Deterministic, unordered by any score: papers dated 2026+ with at least one
// judgeable candidate, picked by a hash of their id.
const sample = sources
  .filter(
    ({ paper, extraction }) =>
      paper.date >= '2026-01-01' && extraction.locations.some(isJudgeableLocation),
  )
  .sort((a, b) => hash(a.paper.id).localeCompare(hash(b.paper.id)))
  .slice(0, REVIEW_SAMPLE_SIZE)
  .sort((a, b) => a.paper.id.localeCompare(b.paper.id, 'en'));

if (values.judge) {
  // With --write-review, judge the review sample itself so the labels grade the model.
  await updatePaperLocationJudgments(values['write-review'] ? sample : sources, {
    enabled: true,
    maximumItems: Number.parseInt(values.judge, 10),
  });
  await stores.paperLocationJudgments.saveToDisk();
}
// Only judgments current for this prompt and input, exactly what generation publishes.
const judgments = await updatePaperLocationJudgments(sources, { enabled: false });
const index = buildPaperLocationIndex(sources, judgments, gazetteer);

// Names that land on many papers are the first place to look for a generic word
// ("Sonnenschein") or a name that collides with ordinary text.
const papersByPlace = new Map<string, number>();
for (const entries of Object.values(index.papers))
  for (const { place } of entries) papersByPlace.set(place, (papersByPlace.get(place) ?? 0) + 1);
const entries = Object.values(index.papers).flat();
console.log(
  JSON.stringify(
    {
      indexBytes: canonicalStringify(index).length,
      papersWithPlaces: Object.keys(index.papers).length,
      places: Object.keys(index.places).length,
      byBasis: count(entries.map(({ basis }) => basis)),
      byKind: count(entries.map(({ place }) => index.places[place].kind)),
      byPrecision: count(entries.map(({ place }) => index.places[place].precision)),
      judgments: judgments.size,
      topPlaces: [...papersByPlace]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 40)
        .map(([place, papers]) => `${index.places[place].name} (${papers})`),
    },
    null,
    2,
  ),
);

if (values['write-review']) {
  if (fs.existsSync(REVIEW_PATH) && !values.force)
    throw new Error(`${REVIEW_PATH} exists; pass --force to overwrite its labels.`);
  const lines = [
    '# Location index review',
    '',
    'Label each candidate in the last column: `a` affected, `c` context only, `n` not this place / wrong match.',
    'List affected sites the extractor missed on the `Fehlend:` line, separated by `;`.',
    'Sample: 50 papers dated 2026+ with a resolvable candidate, chosen by hash of the paper id.',
    '',
  ];
  for (const { paper, extraction } of sample) {
    const id = recordBasename(paper.id);
    const judgment = judgments.get(paper.id);
    const published = new Set((index.papers[id] ?? []).map(({ place }) => place));
    lines.push(
      `## ${id} — ${paper.name?.replace(/\s+/g, ' ')}`,
      '',
      `${paper.paperType}, ${paper.date}. [papers/${id}.json](../../../docs/papers/${id}.json). ` +
        `Judged: ${judgment ? judgment.model : 'no'}.`,
      '',
      '| Ort-ID | Ort | Regel | Modell | veröffentlicht | Fundstelle | Label |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...extraction.locations.filter(isJudgeableLocation).map((location) => {
        const quote = location.evidence[0].quote.replace(/\s+/g, ' ').replace(/\|/g, '\\|');
        const offset = Math.max(0, quote.indexOf(location.evidence[0].text.replace(/\s+/g, ' ')));
        return `| \`${location.placeIds.join(', ')}\` | ${location.name.replace(/\|/g, '\\|')} | ${location.relevance} | ${judgment?.places[location.key] ?? '–'} | ${location.placeIds.some((placeId) => published.has(placeId)) ? 'ja' : 'nein'} | …${quote.slice(Math.max(0, offset - 80), offset + 100)}… | |`;
      }),
      '',
      'Fehlend: ',
      '',
    );
  }
  fs.writeFileSync(REVIEW_PATH, lines.join('\n'));
  console.log(`Wrote ${REVIEW_PATH} (${sample.length} papers).`);
} else if (fs.existsSync(REVIEW_PATH)) {
  reportReview(fs.readFileSync(REVIEW_PATH, 'utf8'));
}

/** Precision of what is published and what the labels say was missed. */
function reportReview(text: string) {
  let published = 0;
  let publishedAffected = 0;
  let labelledAffected = 0;
  let affectedPublished = 0;
  let missing = 0;
  let labelled = 0;
  for (const line of text.split('\n')) {
    const cells = line.split(/(?<!\\)\|/).map((cell) => cell.trim());
    if (line.startsWith('Fehlend:'))
      missing += line
        .slice('Fehlend:'.length)
        .split(';')
        .filter((site) => site.trim()).length;
    if (cells.length < 9 || !cells[1].startsWith('`')) continue;
    const label = cells[7];
    if (!/^[acn]$/.test(label)) continue;
    labelled++;
    const isPublished = cells[5] === 'ja';
    if (isPublished) published++;
    if (isPublished && label === 'a') publishedAffected++;
    if (label === 'a') labelledAffected++;
    if (label === 'a' && isPublished) affectedPublished++;
  }
  if (labelled === 0) {
    console.log(`${REVIEW_PATH}: no labels yet.`);
    return;
  }
  console.log(
    JSON.stringify(
      {
        labelledCandidates: labelled,
        publishedPrecision: published ? round(publishedAffected / published) : null,
        candidateRecall: labelledAffected ? round(affectedPublished / labelledAffected) : null,
        missedSitesNotFoundAtAll: missing,
      },
      null,
      2,
    ),
  );
}

function count(values: string[]) {
  const counts: Record<string, number> = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}
function hash(text: string) {
  return createHash('sha256').update(text).digest('hex');
}
function round(value: number) {
  return Math.round(value * 1000) / 1000;
}
