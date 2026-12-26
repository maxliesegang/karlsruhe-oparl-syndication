import { Ajv2020 } from 'ajv/dist/2020.js';
import { locationSchemas, validateLocationArtifacts } from '../src/locations/contract.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import { LlmRunBudget } from '../src/services/llm/budget.js';
import { LocationGazetteer } from '../src/location-gazetteer.js';
import { logger } from '../src/logger.js';
import { PaperLocationJudge } from '../src/services/llm/tasks/paper-location-judge.js';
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

function addPaper(
  id: string,
  name: string,
  date: string,
  text: string,
  sittingStart?: string,
): Paper {
  const attachment = { ...file(id, 'Beschlussvorlage'), date, modified: date };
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
    consultation: sittingStart
      ? [
          {
            id: `https://example.test/consultations/${id}`,
            type: 'Consultation',
            agendaItem: `https://example.test/agendaItems/${id}`,
            meeting: `https://example.test/meetings/${id}`,
            organization: [],
            role: 'Entscheidung',
            created: '2026-07-01T00:00:00Z',
            modified: '2026-07-02T00:00:00Z',
          },
        ]
      : [],
    created: '2026-07-01T00:00:00Z',
    modified: '2026-07-02T00:00:00Z',
  };
  if (sittingStart)
    stores.meetings.add({
      id: `https://example.test/meetings/${id}`,
      type: 'Meeting',
      name: 'Gemeinderat',
      start: sittingStart,
      end: sittingStart,
      location: {} as never,
      organization: [],
      created: '2026-07-01T00:00:00Z',
      modified: '2026-07-02T00:00:00Z',
      agendaItem: [],
    });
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

const options = {
  enabled: true,
  promptVersion: 'test-v1',
  minimumPromptVersion: 'test-v1',
  maximumItems: 10,
  concurrency: 1,

  now: () => new Date('2026-08-01T00:00:00Z'),
};

const judgedPaperIds = (judge: ReturnType<typeof fakeJudge>) =>
  judge.judge.mock.calls.map(([request]) => request.sessionId);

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

  it('distinguishes coverage from published results and resolves document pages', async () => {
    addPaper('1', 'Konzerthaus', '2026-07-01', '');
    addPaper('2', 'Finanzen', '2026-07-01', '');
    addPaper(
      '3',
      'Neubau',
      '2026-07-01',
      'Erste Seite\n-- 1 of 2 --\nUmbau der Bismarckstraße.\n-- 2 of 2 --',
    );
    addPaper('4', 'Umbau', '2026-07-01', 'Konzerthaus');
    const sources = buildPaperLocationSources(gazetteer);
    const unjudged = buildPaperLocationIndex(sources, new Map(), gazetteer);
    expect(unjudged.index.coverage).toEqual({
      '1': { status: 'title-only' },
      '2': { status: 'no-candidates' },
      '3': { status: 'pending' },
      '4': { status: 'pending' },
    });
    const judgments = await updatePaperLocationJudgments(sources, {
      ...options,
      judge: fakeJudge({ Bismarckstraße: 'affected' }),
    });
    const { index } = buildPaperLocationIndex(sources, judgments, gazetteer);
    expect(index.coverage['4'].status).toBe('judged');
    expect(index.papers['4']).toBeUndefined();
    expect(index.papers['3'][0]).toMatchObject({ page: 2, file: '3' });
    const stale = buildPaperLocationIndex(
      buildPaperLocationSources(gazetteer),
      new Map(),
      gazetteer,
    );
    expect(stale.index.coverage['3'].status).toBe('stale');
  });

  it('only treats a neighbourhood name as a station in an explicit transit title', () => {
    for (const [id, title] of [
      'Dammerstock Aufstockung Nürnberger Straße 5a',
      'Hofgut Maxau',
      'Umbau der Haltestelle Dammerstock',
    ].entries())
      addPaper(String(id), title, '2026-07-01', '');
    const g: LocationGazetteer = {
      ...gazetteer,
      places: ['Dammerstock', 'Maxau'].map((name) => ({
        ...gazetteer.places[1],
        id: name,
        name,
        kind: 'transit',
      })),
    };
    const { index } = buildPaperLocationIndex(buildPaperLocationSources(g), new Map(), g);
    expect(Object.keys(index.papers)).toEqual(['2']);
  });

  it('flags only candidate lists exceeding the model limit', async () => {
    const names = Array.from(
      { length: 31 },
      (_, i) => 'Testschule' + String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)),
    );
    const g: LocationGazetteer = {
      ...gazetteer,
      places: names.map((name) => ({ ...gazetteer.places[1], id: name, name })),
    };
    for (const n of [30, 31])
      addPaper(String(n), 'Schulplanung', '2026-07-01', names.slice(0, n).join(', '));
    const sources = buildPaperLocationSources(g);
    const judge = fakeJudge({});
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    const { index } = buildPaperLocationIndex(sources, judgments, g);
    expect(index.coverage['30']).toEqual({ status: 'judged' });
    expect(index.coverage['31']).toEqual({ status: 'judged', truncated: true });
    expect(judge.judge.mock.calls.map(([r]) => r.candidates.length)).toEqual([30, 30]);
  });

  it('validates both schemas, rejects broken references and invalid positions', () => {
    addPaper('1', 'Konzerthaus und Bismarckstraße', '2026-07-01', '');
    const pair = buildPaperLocationIndex(
      buildPaperLocationSources(gazetteer),
      new Map(),
      gazetteer,
    );
    validateLocationArtifacts(pair);
    const [index, geo] = locationSchemas().map((schema) => new Ajv2020().compile(schema));
    expect(index(pair.index)).toBe(true);
    expect(geo(pair.geometry)).toBe(true);
    expect(index({ ...pair.index, coverage: { 1: { status: 'unknown' } } })).toBe(false);
    const first = pair.geometry.features[0];
    for (const coordinates of [[8], [8, 100], [8, 49, 9]]) {
      const corrupted = {
        ...pair.geometry,
        features: [{ ...first, geometry: { type: 'Point', coordinates } }],
      };
      expect(geo(corrupted)).toBe(false);
    }
    pair.geometry.features.push(first);
    expect(() => validateLocationArtifacts(pair)).toThrow('Invalid location feature');
    pair.geometry.features = [];
    expect(() => validateLocationArtifacts(pair)).toThrow('Invalid paper location');
  });

  it('keeps area boundaries out of affected links and joins them to GeoJSON through the cache', async () => {
    addPaper('7', 'Gebiet zwischen Konzerthaus und Bismarckstraße', '2026-07-01', '');
    const sources = buildPaperLocationSources(gazetteer);
    const judge: PaperLocationJudge = {
      providerName: 'fixture',
      model: 'test',
      judge: async ({ candidates }) => ({
        places: Object.fromEntries(candidates.map((c) => [c.id, 'context' as const])),
        units: [
          {
            form: 'area',
            targets: [],
            boundaries: candidates.map((c) => c.id),
            locators: [],
            endpoints: [],
          },
        ],
      }),
    };
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    const pair = buildPaperLocationIndex(sources, judgments, gazetteer);
    validateLocationArtifacts(pair);
    expect(pair.index.papers['7']).toBeUndefined();
    const area = pair.index.spatial!['7'];
    expect(area.units[0].boundaries).toEqual(['osm:poi:way/2', 'osm:street:way/1']);
    expect(area.references.map((r) => r.place)).toEqual(area.units[0].boundaries);
    expect(pair.geometry.features.map((f) => f.id)).toEqual(area.units[0].boundaries);
    area.units[0].boundaries = ['missing'];
    expect(() => validateLocationArtifacts(pair)).toThrow();
  });

  it('publishes only title evidence for a paper no model has judged', () => {
    addPaper('1', 'Brandschutz im Konzerthaus', '2025-03-01', 'Umbau der Bismarckstraße geplant.');
    const sources = buildPaperLocationSources(gazetteer);
    const { index } = buildPaperLocationIndex(sources, new Map(), gazetteer);
    expect(index.papers['1']).toEqual([
      { place: 'osm:poi:way/2', basis: 'title', quote: 'Brandschutz im Konzerthaus' },
    ]);
    expect(Object.keys(index.places)).toEqual(['osm:poi:way/2']);
    expect(index).toMatchObject({ attribution: '© OpenStreetMap contributors' });
  });

  it('publishes the geometry separately, for exactly the places the index lists', async () => {
    addPaper('3', 'Brandschutz im Konzerthaus', '2026-07-01', 'Umbau der Bismarckstraße geplant.');
    const sources = buildPaperLocationSources(gazetteer);
    const judge = fakeJudge({ Bismarckstraße: 'affected', Konzerthaus: 'affected' });
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    const { index, geometry } = buildPaperLocationIndex(sources, judgments, gazetteer);

    // A viewer can resolve every listed place, and the geometry file carries nothing else.
    expect(geometry.features.map((f) => f.id)).toEqual(Object.keys(index.places).sort());
    expect(geometry.features.find((f) => f.id === 'osm:poi:way/2')?.geometry).toEqual({
      type: 'Point',
      coordinates: [8.4, 49.01],
    });
    expect(Object.values(index.places).some((place) => 'geometry' in place)).toBe(false);
    // Both are ODbL-derived and must say so.
    expect(geometry).toMatchObject({
      version: index.version,
      license: index.license,
      attribution: '© OpenStreetMap contributors',
    });
  });

  it('publishes what the model judged affected, including body-only places', async () => {
    addPaper('2', 'Brandschutz im Konzerthaus', '2026-07-01', 'Umbau der Bismarckstraße geplant.');
    const sources = buildPaperLocationSources(gazetteer);
    const judge = fakeJudge({ Bismarckstraße: 'affected', Konzerthaus: 'context' });
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    const { index } = buildPaperLocationIndex(sources, judgments, gazetteer);
    expect(index.papers['2']).toEqual([
      expect.objectContaining({ place: 'osm:street:way/1', basis: 'model', file: '2' }),
    ]);
    // The model answers with candidate ids, never with names it could invent.
    expect(judge.judge.mock.calls[0][0].candidates.map(({ id }) => id)).toEqual(['O1', 'O2']);
  });

  it('does not publish a station for a judged place that only shares its name', async () => {
    const stations = {
      ...gazetteer,
      places: [{ ...gazetteer.places[1], name: 'Karlsruhe West', kind: 'transit' as const }],
    };
    addPaper('1', 'Sanierung', '2026-07-01', 'Sanierung der Deponie Karlsruhe West.');
    addPaper('2', 'Umbau', '2026-07-01', 'Umbau der Haltestelle Karlsruhe West.');
    const sources = buildPaperLocationSources(stations);
    const judgments = await updatePaperLocationJudgments(sources, {
      ...options,
      judge: fakeJudge({ 'Karlsruhe West': 'affected' }),
    });
    expect(judgments.size).toBe(2);
    expect(Object.keys(buildPaperLocationIndex(sources, judgments, stations).index.papers)).toEqual(
      ['2'],
    );
  });

  it('sends no paper whose places all come from its title, and publishes them from the title', async () => {
    addPaper('4', 'Brandschutz im Konzerthaus', '2026-07-01', 'Keine Ortsangabe im Text.');
    const sources = buildPaperLocationSources(gazetteer);
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    const judgments = await updatePaperLocationJudgments(sources, { ...options, judge });
    expect(judge.judge).not.toHaveBeenCalled();
    expect(buildPaperLocationIndex(sources, judgments, gazetteer).index.papers['4']).toEqual([
      expect.objectContaining({ place: 'osm:poi:way/2', basis: 'title' }),
    ]);
  });

  it('reuses a current judgment and never sends an unchanged input twice', async () => {
    addPaper('3', 'Brandschutz im Konzerthaus', '2026-07-01', 'Umbau im Konzerthaus.');
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), { ...options, judge });
    const reused = await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), {
      ...options,
      judge,
    });
    expect(judge.judge).toHaveBeenCalledOnce();
    expect([...reused.keys()]).toEqual(['https://example.test/papers/3']);
  });

  it('judges papers on a recent agenda first and backfills the archive newest first', async () => {
    addPaper('10', 'Konzerthaus', '2019-03-01', 'Umbau im Konzerthaus.');
    addPaper('11', 'Konzerthaus', '2024-03-01', 'Umbau im Konzerthaus.');
    // An old Vorlage back on next month's agenda is current, measured from the sitting.
    addPaper('12', 'Konzerthaus', '2018-03-01', 'Umbau im Konzerthaus.', '2026-09-01T17:00:00Z');
    addPaper('13', 'Konzerthaus', '2026-06-01', 'Umbau im Konzerthaus.');
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), { ...options, judge });
    expect(judgedPaperIds(judge)).toEqual([
      'karlsruhe-locations-12',
      'karlsruhe-locations-13',
      'karlsruhe-locations-11',
      'karlsruhe-locations-10',
    ]);
  });

  it('leaves the archive to spare quota while current papers are still judged', async () => {
    addPaper('20', 'Konzerthaus', '2019-03-01', 'Umbau im Konzerthaus.');
    addPaper('21', 'Konzerthaus', '2026-06-01', 'Umbau im Konzerthaus.');
    vi.spyOn(logger, 'info').mockImplementation(() => undefined);
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    // The burst limit permits horizon work but pauses the backlog.
    const budget = new LlmRunBudget({
      readUsage: async () => ({ windows: [{ type: 'burst', id: '5h', usagePercent: 65 }] }),
    });
    const judgments = await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), {
      ...options,
      judge,
      budget,
    });
    expect(judgedPaperIds(judge)).toEqual(['karlsruhe-locations-21']);
    expect([...judgments.keys()]).toEqual(['https://example.test/papers/21']);
  });

  it('keeps an older judgment published down to the minimum version and upgrades it', async () => {
    addPaper('30', 'Konzerthaus', '2026-06-01', 'Umbau im Konzerthaus.');
    const first = fakeJudge({ Konzerthaus: 'affected' });
    await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), {
      ...options,
      judge: first,
    });
    const sources = buildPaperLocationSources(gazetteer);

    // A style bump: the old judgment stays visible while the new one is pending.
    const kept = await updatePaperLocationJudgments(sources, {
      ...options,
      enabled: false,
      promptVersion: 'test-v2',
      minimumPromptVersion: 'test-v1',
    });
    expect(kept.get('https://example.test/papers/30')?.promptVersion).toBe('test-v1');

    // A bump that fixes wrong judgments raises the minimum and withdraws them at once.
    const withdrawn = await updatePaperLocationJudgments(sources, {
      ...options,
      enabled: false,
      promptVersion: 'test-v2',
      minimumPromptVersion: 'test-v2',
    });
    expect(withdrawn.size).toBe(0);

    const second = fakeJudge({ Konzerthaus: 'context' });
    const upgraded = await updatePaperLocationJudgments(sources, {
      ...options,
      judge: second,
      promptVersion: 'test-v2',
    });
    expect(second.judge).toHaveBeenCalledOnce();
    expect(upgraded.get('https://example.test/papers/30')?.promptVersion).toBe('test-v2');
  });

  it('re-judges a paper whose candidates changed and hides the stale judgment meanwhile', async () => {
    const paper = addPaper('40', 'Konzerthaus', '2026-06-01', 'Umbau im Konzerthaus.');
    const judge = fakeJudge({ Konzerthaus: 'affected' });
    await updatePaperLocationJudgments(buildPaperLocationSources(gazetteer), { ...options, judge });
    stores.fileContents.add({
      ...stores.fileContents.getById(paper.auxiliaryFile[0].id)!,
      extractedText: 'Neu: Umbau der Bismarckstraße.',
    });
    const sources = buildPaperLocationSources(gazetteer);
    const hidden = await updatePaperLocationJudgments(sources, { ...options, enabled: false });
    expect(hidden.size).toBe(0);
    expect(buildPaperLocationIndex(sources, hidden, gazetteer).index.papers['40']).toEqual([
      expect.objectContaining({ basis: 'title' }),
    ]);
    await updatePaperLocationJudgments(sources, { ...options, judge });
    expect(judge.judge).toHaveBeenCalledTimes(2);
  });

  it('fails open per paper and logs a run in which every attempt failed', async () => {
    addPaper('5', 'Brandschutz im Konzerthaus', '2026-07-01', 'Umbau im Konzerthaus.');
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
