import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import { LocationGazetteer } from '../src/location-gazetteer.js';
import { logger } from '../src/logger.js';
import { PaperLocationJudge } from '../src/services/llm/paper-location-judge.js';
import {
  buildPaperLocationIndex,
  buildPaperLocationSources,
} from '../src/services/paper-location-index-service.js';
import { updatePaperLocationJudgments } from '../src/services/paper-location-judgment-service.js';
import { stores } from '../src/store/index.js';
import { OParlFile, Paper } from '../src/types/index.js';

const originalExtractPdfText = config.extractPdfText;

const gazetteer: LocationGazetteer = {
  version: 3,
  sources: {
    osm: {
      url: 'https://example.test/overpass',
      license: 'ODbL 1.0',
      attribution: '© OpenStreetMap contributors',
      note: '',
      sha256: '',
    },
  },
  places: [
    {
      id: 'osm:street:way/1',
      name: 'Bismarckstraße',
      kind: 'street',
      source: 'osm',
      precision: 'extent',
      geometry: {
        type: 'LineString',
        coordinates: [
          [8.4, 49],
          [8.41, 49],
        ],
      },
    },
    {
      id: 'osm:poi:way/2',
      name: 'Konzerthaus',
      kind: 'building',
      source: 'osm',
      precision: 'site',
      geometry: { type: 'Point', coordinates: [8.4, 49.01] },
    },
  ],
};

function file(id: string, name: string): OParlFile {
  return {
    id: `https://example.test/files/${id}`,
    type: 'File',
    name,
    fileName: `${id}.pdf`,
    mimeType: 'application/pdf',
    date: '2026-07-01',
    accessUrl: `https://example.test/files/${id}`,
    downloadUrl: `https://example.test/files/${id}/download`,
    created: '2026-07-01T00:00:00Z',
    modified: '2026-07-02T00:00:00Z',
  };
}

function addPaper(id: string, name: string, date: string, text: string): Paper {
  const attachment = file(id, 'Beschlussvorlage');
  const paper: Paper = {
    id: `https://example.test/papers/${id}`,
    type: 'Paper',
    body: 'https://example.test/bodies/1',
    name,
    reference: `2026/${id}`,
    date,
    paperType: 'Beschlussvorlage',
    auxiliaryFile: [attachment],
    underDirectionOf: [],
    consultation: [],
    created: '2026-07-01T00:00:00Z',
    modified: '2026-07-02T00:00:00Z',
  };
  stores.papers.add(paper);
  stores.fileContents.add({
    id: attachment.id,
    downloadUrl: attachment.downloadUrl,
    fileModified: attachment.modified,
    lastModifiedExtractedDate: attachment.modified,
    extractedText: text,
  });
  return paper;
}

function fakeJudge(roles: Record<string, 'affected' | 'context' | 'none'>) {
  const judge = vi.fn<PaperLocationJudge['judge']>(async (request) => ({
    places: Object.fromEntries(
      request.candidates.map(({ id, name }) => [id, roles[name] ?? 'none']),
    ),
  }));
  return { providerName: 'test-provider', model: 'test-model', judge } satisfies PaperLocationJudge;
}

const options = { enabled: true, promptVersion: 'test-v1', maximumItems: 10, concurrency: 1 };

describe('paper location index', () => {
  beforeEach(() => {
    stores.clear();
    config.extractPdfText = false;
  });
  afterEach(() => {
    stores.clear();
    config.extractPdfText = originalExtractPdfText;
    vi.restoreAllMocks();
  });

  it('publishes only title evidence for a paper no model has judged', () => {
    addPaper('1', 'Brandschutz im Konzerthaus', '2025-03-01', 'Umbau der Bismarckstraße geplant.');
    const sources = buildPaperLocationSources(gazetteer);
    const index = buildPaperLocationIndex(sources, new Map(), gazetteer);
    expect(index.papers['1']).toEqual([
      { place: 'osm:poi:way/2', basis: 'title', quote: 'Brandschutz im Konzerthaus' },
    ]);
    expect(Object.keys(index.places)).toEqual(['osm:poi:way/2']);
    expect(index).toMatchObject({ attribution: '© OpenStreetMap contributors' });
  });

  it('publishes what the model judged affected, including body-only places', async () => {
    addPaper('2', 'Brandschutz im Konzerthaus', '2026-07-01', 'Umbau der Bismarckstraße geplant.');
    const sources = buildPaperLocationSources(gazetteer);
    const judge = fakeJudge({ Bismarckstraße: 'affected', Konzerthaus: 'context' });
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    const index = buildPaperLocationIndex(sources, judgments, gazetteer);
    expect(index.papers['2']).toEqual([
      expect.objectContaining({ place: 'osm:street:way/1', basis: 'model', file: '2' }),
    ]);
    // The model answers with candidate ids, never with names it could invent.
    expect(judge.judge.mock.calls[0][0].candidates.map(({ id }) => id)).toEqual(['O1', 'O2']);
  });

  it('reuses a current judgment and leaves papers before 2026 unjudged', async () => {
    addPaper('3', 'Brandschutz im Konzerthaus', '2026-07-01', 'Text.');
    addPaper('4', 'Konzerthaus', '2025-07-01', 'Text.');
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), { ...options, judge });
    const reused = await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), {
      ...options,
      judge,
    });
    expect(judge.judge).toHaveBeenCalledOnce();
    expect([...reused.keys()]).toEqual(['https://example.test/papers/3']);
  });

  it('fails open per paper and logs a run in which every attempt failed', async () => {
    addPaper('5', 'Brandschutz im Konzerthaus', '2026-07-01', 'Text.');
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const judge = {
      providerName: 'test-provider',
      model: 'test-model',
      judge: vi.fn().mockRejectedValue(new Error('expired key')),
    };
    const judgments = await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), {
      ...options,
      judge,
    });
    expect(judgments.size).toBe(0);
    expect(error.mock.calls[0][0]).toContain('attempt(s) failed this run');
  });
});
