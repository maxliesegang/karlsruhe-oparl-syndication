import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  loadFromDisk: vi.fn(),
  clear: vi.fn(),
  saveToDisk: vi.fn(),
  waitForPendingExtractions: vi.fn(),
  synchronizeOrganizations: vi.fn(),
  synchronizeMeetings: vi.fn(),
  synchronizePapers: vi.fn(),
  buildAgendaFeed: vi.fn().mockReturnValue({ items: [] }),
  buildAgendaItemRecords: vi.fn().mockReturnValue([]),
  writeFullFeed: vi.fn(),
  writeRecentFeed: vi.fn(),
  writeFilteredFeeds: vi.fn().mockResolvedValue([]),
  writeLandingPage: vi.fn(),
  updatePaperDistrictIndex: vi.fn().mockResolvedValue({ version: 2, districts: [], papers: {} }),
  runSummariesCurrent: vi.fn(),
  runSummariesArchive: vi.fn(),
  runLocationsCurrent: vi.fn(),
  runLocationsArchive: vi.fn(),
  preparePaperSummaries: vi.fn(),
  updateMeetingDigests: vi.fn().mockResolvedValue([]),
  writeMeetingDigestFeed: vi.fn().mockResolvedValue({ items: [] }),
  createPaperDistrictResolver: vi.fn().mockReturnValue(() => []),
  addLocatedDistricts: vi.fn().mockReturnValue({ located: true }),
  readDistrictBoundaries: vi.fn().mockResolvedValue({ features: [] }),
  writePaperDistrictIndex: vi.fn(),
  buildPaperSubmitterIndex: vi.fn().mockReturnValue({ version: 1, papers: {} }),
  writePaperSubmitterIndex: vi.fn(),
  createPaperSubmitterResolver: vi.fn().mockReturnValue(() => []),
  buildPaperRelationIndex: vi.fn().mockReturnValue({ version: 1, papers: {} }),
  writePaperRelationIndex: vi.fn(),
  buildPaperSimilarityIndex: vi.fn().mockReturnValue({ version: 4, papers: {} }),
  writePaperSimilarityIndex: vi.fn(),
  readLocationGazetteer: vi.fn().mockResolvedValue({ version: 3, sources: {}, places: [] }),
  buildPaperLocationSources: vi.fn().mockReturnValue([]),
  preparePaperLocationJudgments: vi.fn(),
  buildPaperLocationIndex: vi.fn().mockReturnValue({
    index: { version: 4, places: {}, papers: {}, coverage: {} },
    geometry: { version: 4, type: 'FeatureCollection', features: [] },
  }),
  writePaperLocationIndex: vi.fn(),
  updatePaperVoteIndex: vi.fn(),
  resolveMissingConsultationPapers: vi.fn(),
  writeJsonToDocs: vi.fn(),
  readJsonFromDocs: vi.fn().mockResolvedValue(null),
}));

vi.mock('../src/store/index.js', () => ({
  stores: {
    loadFromDisk: mocks.loadFromDisk,
    clear: mocks.clear,
    saveToDisk: mocks.saveToDisk,
    meetings: {
      getIncrementalSyncStart: vi.fn(),
      getAll: vi.fn().mockReturnValue([]),
    },
    papers: { getIncrementalSyncStart: vi.fn() },
    consultations: { removeResolved: vi.fn().mockReturnValue(0) },
    fileContents: { waitForPendingExtractions: mocks.waitForPendingExtractions },
  },
}));

vi.mock('../src/api/index.js', () => ({
  synchronizeOrganizations: mocks.synchronizeOrganizations,
  synchronizeMeetings: mocks.synchronizeMeetings,
  synchronizePapers: mocks.synchronizePapers,
}));

vi.mock('../src/feed.js', () => ({
  buildAgendaFeed: mocks.buildAgendaFeed,
  writeFullFeed: mocks.writeFullFeed,
  writeRecentFeed: mocks.writeRecentFeed,
}));

vi.mock('../src/services/meeting-digest-service.js', () => ({
  updateMeetingDigests: mocks.updateMeetingDigests,
}));

vi.mock('../src/services/paper-vote-index-service.js', () => ({
  updatePaperVoteIndex: mocks.updatePaperVoteIndex,
}));

vi.mock('../src/meeting-digest-feed.js', () => ({
  writeMeetingDigestFeed: mocks.writeMeetingDigestFeed,
}));

vi.mock('../src/filtered-feeds.js', () => ({
  writeFilteredFeeds: mocks.writeFilteredFeeds,
}));

vi.mock('../src/landing-page.js', () => ({
  LANDING_PAGE_FILE_NAME: 'index.html',
  writeLandingPage: mocks.writeLandingPage,
}));

vi.mock('../src/services/paper-district-index-service.js', () => ({
  updatePaperDistrictIndex: mocks.updatePaperDistrictIndex,
  createPaperDistrictResolver: mocks.createPaperDistrictResolver,
  addLocatedDistricts: mocks.addLocatedDistricts,
  readDistrictBoundaries: mocks.readDistrictBoundaries,
  writePaperDistrictIndex: mocks.writePaperDistrictIndex,
}));

vi.mock('../src/services/paper-submitter-index-service.js', () => ({
  buildPaperSubmitterIndex: mocks.buildPaperSubmitterIndex,
  writePaperSubmitterIndex: mocks.writePaperSubmitterIndex,
  createPaperSubmitterResolver: mocks.createPaperSubmitterResolver,
}));

vi.mock('../src/services/paper-relation-index-service.js', () => ({
  buildPaperRelationIndex: mocks.buildPaperRelationIndex,
  writePaperRelationIndex: mocks.writePaperRelationIndex,
}));

vi.mock('../src/services/paper-similarity-index-service.js', () => ({
  buildPaperSimilarityIndex: mocks.buildPaperSimilarityIndex,
  writePaperSimilarityIndex: mocks.writePaperSimilarityIndex,
}));

vi.mock('../src/location-gazetteer.js', () => ({
  readLocationGazetteer: mocks.readLocationGazetteer,
}));

vi.mock('../src/services/paper-location-index-service.js', () => ({
  PAPER_LOCATION_INDEX_FILE_NAME: 'paper-orte.json',
  PLACE_GEOMETRY_FILE_NAME: 'orte.geojson',
  buildPaperLocationSources: mocks.buildPaperLocationSources,
  buildPaperLocationIndex: mocks.buildPaperLocationIndex,
  writePaperLocationIndex: mocks.writePaperLocationIndex,
}));

vi.mock('../src/services/paper-location-judgment-service.js', () => ({
  preparePaperLocationJudgments: mocks.preparePaperLocationJudgments,
}));

vi.mock('../src/services/agenda-item-record-service.js', () => ({
  buildAgendaItemRecords: mocks.buildAgendaItemRecords,
}));

vi.mock('../src/services/paper-summary-service.js', () => ({
  preparePaperSummaries: mocks.preparePaperSummaries,
  writePaperSummarySchema: vi.fn(),
}));

vi.mock('../src/docs-files.js', () => ({
  writeJsonToDocs: mocks.writeJsonToDocs,
  readJsonFromDocs: mocks.readJsonFromDocs,
}));

vi.mock('../src/services/consultation-resolution-service.js', () => ({
  resolveMissingConsultationPapers: mocks.resolveMissingConsultationPapers,
}));

import { runFeedGeneration } from '../src/services/feed-generation-service.js';
import { config } from '../src/config.js';
import { LlmRunBudget } from '../src/llm-budget.js';

describe('generation service cache handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.preparePaperSummaries.mockImplementation(() => ({
      summaries: new Map(),
      work: { runCurrent: mocks.runSummariesCurrent, runArchive: mocks.runSummariesArchive },
    }));
    mocks.preparePaperLocationJudgments.mockImplementation(() => ({
      judgments: new Map(),
      work: { runCurrent: mocks.runLocationsCurrent, runArchive: mocks.runLocationsArchive },
    }));
  });

  it('loads the archive and ignores incremental cursors for a requested full reconciliation', async () => {
    await runFeedGeneration({ clearCache: true });

    expect(mocks.clear).not.toHaveBeenCalled();
    expect(mocks.loadFromDisk).toHaveBeenCalledOnce();
    expect(mocks.synchronizeOrganizations).toHaveBeenCalledOnce();
    expect(mocks.synchronizeMeetings).toHaveBeenCalledWith(undefined);
    expect(mocks.synchronizePapers).toHaveBeenCalledWith(undefined);
    expect(mocks.saveToDisk).toHaveBeenCalledOnce();
  });

  it('loads the persisted cache during a normal incremental run', async () => {
    await runFeedGeneration();

    expect(mocks.clear).not.toHaveBeenCalled();
    expect(mocks.loadFromDisk).toHaveBeenCalledOnce();
  });

  it('waits for extraction and refreshes enrichments before building filtered records', async () => {
    await runFeedGeneration();

    const extractionOrder = mocks.waitForPendingExtractions.mock.invocationCallOrder[0];
    const districtUpdateOrder = mocks.updatePaperDistrictIndex.mock.invocationCallOrder[0];
    const summaryUpdateOrder = mocks.runSummariesArchive.mock.invocationCallOrder[0];
    const recordBuildOrder = mocks.buildAgendaItemRecords.mock.invocationCallOrder[0];

    expect(extractionOrder).toBeLessThan(districtUpdateOrder);
    expect(districtUpdateOrder).toBeLessThan(summaryUpdateOrder);
    expect(summaryUpdateOrder).toBeLessThan(recordBuildOrder);

    // The feed resolver is built from the very index update just returned, not from a
    // re-read of the published file, so the artifact and the feed cannot disagree.
    expect(mocks.createPaperDistrictResolver).toHaveBeenCalledWith(
      await mocks.updatePaperDistrictIndex.mock.results[0].value,
    );

    // The submitter index must be built after extraction (so newly extracted
    // letterheads are seen) and reused for the records, so the published artifact
    // and the feed categories cannot disagree.
    const submitterBuildOrder = mocks.buildPaperSubmitterIndex.mock.invocationCallOrder[0];
    expect(extractionOrder).toBeLessThan(submitterBuildOrder);
    expect(submitterBuildOrder).toBeLessThan(recordBuildOrder);
    expect(mocks.writePaperSubmitterIndex).toHaveBeenCalledWith({ version: 1, papers: {} });
    expect(mocks.createPaperSubmitterResolver).toHaveBeenCalledWith({ version: 1, papers: {} });
  });

  it('caps the main feed while passing the complete record set to filtered feeds', async () => {
    const records = Array.from({ length: config.feedMaxItemCount + 1 }, (_, id) => ({ id }));
    mocks.buildAgendaItemRecords.mockReturnValueOnce(records);

    await runFeedGeneration();

    expect(mocks.buildAgendaFeed).toHaveBeenCalledWith(records.slice(0, config.feedMaxItemCount));
    expect(mocks.writeFilteredFeeds).toHaveBeenCalledWith(records);
  });

  it('publishes similarity using the exact relation index built after extraction and advertises both artifacts', async () => {
    await runFeedGeneration();
    const relations = mocks.buildPaperRelationIndex.mock.results[0].value;
    expect(mocks.buildPaperRelationIndex).toHaveBeenCalledOnce();
    expect(mocks.writePaperRelationIndex).toHaveBeenCalledWith(relations);
    expect(mocks.buildPaperSimilarityIndex).toHaveBeenCalledWith(relations);
    expect(mocks.writePaperSimilarityIndex).toHaveBeenCalledWith(
      mocks.buildPaperSimilarityIndex.mock.results[0].value,
    );
    expect(mocks.waitForPendingExtractions.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.buildPaperRelationIndex.mock.invocationCallOrder[0],
    );
    const manifest = mocks.writeJsonToDocs.mock.calls[0][0] as { artifacts: string[] };
    expect(manifest.artifacts).toContain('paper-relations.json');
    expect(manifest.artifacts).toContain('schemas/paper-relations.schema.json');
    expect(manifest.artifacts).toContain('paper-similar.json');
    expect(manifest.artifacts).toContain('schemas/paper-similar.schema.json');
    expect(manifest.artifacts).toContain('schemas/paper-summary.schema.json');
    expect(manifest.artifacts).toContain('paper-stadtteile.json');
    expect(manifest.artifacts).toContain('schemas/paper-stadtteile.schema.json');
    expect(manifest.artifacts).toContain('stadtteile.geojson');
    expect(manifest.artifacts).toContain('schemas/stadtteile.schema.json');
    expect(manifest.artifacts).toContain('paper-submitters.json');
    expect(manifest.artifacts).toContain('schemas/paper-submitters.schema.json');
    expect(manifest.artifacts).toContain('paper-votes.json');
    expect(manifest.artifacts).toContain('schemas/paper-votes.schema.json');
  });

  it('publishes places from the one extraction the judgments saw, and judges nothing without summaries', async () => {
    await runFeedGeneration({ generateSummaries: false });
    const gazetteer = await mocks.readLocationGazetteer.mock.results[0].value;
    const sources = mocks.buildPaperLocationSources.mock.results[0].value;
    expect(mocks.buildPaperLocationSources).toHaveBeenCalledOnce();
    expect(mocks.preparePaperLocationJudgments).toHaveBeenCalledWith(sources, {
      enabled: false,
      budget: expect.any(Object),
    });
    const { judgments } = mocks.preparePaperLocationJudgments.mock.results[0].value;
    expect(mocks.buildPaperLocationIndex).toHaveBeenCalledWith(sources, judgments, gazetteer);
    expect(mocks.writePaperLocationIndex).toHaveBeenCalledWith(
      mocks.buildPaperLocationIndex.mock.results[0].value,
    );
    // The Stadtteile by location come from the very places published above.
    expect(mocks.addLocatedDistricts).toHaveBeenCalledWith(
      await mocks.updatePaperDistrictIndex.mock.results[0].value,
      mocks.buildPaperLocationIndex.mock.results[0].value,
      await mocks.readDistrictBoundaries.mock.results[0].value,
    );
    expect(mocks.writePaperDistrictIndex).toHaveBeenCalledWith(
      mocks.addLocatedDistricts.mock.results[0].value,
    );
    const manifest = mocks.writeJsonToDocs.mock.calls[0][0] as { artifacts: string[] };
    expect(manifest.artifacts).toEqual(
      expect.arrayContaining([
        'paper-orte.json',
        'orte.geojson',
        'schemas/paper-orte.schema.json',
        'schemas/orte.schema.json',
        'locations/',
      ]),
    );
  });

  it('generates the landing page from the feeds this run actually wrote', async () => {
    const descriptors = [
      { type: 'committee', id: 'gr/1', title: 'A', path: 'gremien/1.xml', url: 'u', entryCount: 3 },
    ];
    mocks.writeFilteredFeeds.mockResolvedValueOnce(descriptors);
    mocks.buildAgendaFeed.mockReturnValueOnce({ items: [{}, {}] });

    await runFeedGeneration();

    // Passing through writeFilteredFeeds' return value is what keeps the page from
    // drifting: a feed that was written is necessarily a feed that gets linked.
    expect(mocks.writeLandingPage).toHaveBeenCalledWith({
      filteredFeeds: descriptors,
      fullFeedEntryCount: 2,
      meetingDigestEntryCount: 0,
    });
    const manifest = mocks.writeJsonToDocs.mock.calls[0]?.[0] as { artifacts: string[] };
    expect(manifest.artifacts).toContain('index.html');
  });

  it('skips every provider call when summaries are disabled for the run', async () => {
    // `npm run generate:no-summaries` must not bill the LLM provider while an agent
    // regenerates docs/ to check an unrelated artifact.
    await runFeedGeneration({ generateSummaries: false });

    expect(mocks.preparePaperSummaries).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ enabled: false }),
    );
  });

  it('leaves the configured summary setting alone when the run does not override it', async () => {
    await runFeedGeneration();

    expect(mocks.preparePaperSummaries).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ enabled: undefined }),
    );
  });

  it('gives every LLM step one shared budget and serves all current work before any archive work', async () => {
    await runFeedGeneration();

    const summaryBudget = mocks.preparePaperSummaries.mock.calls[0][1].budget;
    const digestBudget = mocks.updateMeetingDigests.mock.calls[0][2].budget;
    const locationBudget = mocks.preparePaperLocationJudgments.mock.calls[0][1].budget;
    // The same instance: each step gets what the earlier ones left of the time and
    // quota, not a fresh budget of its own.
    expect(summaryBudget).toBeInstanceOf(LlmRunBudget);
    expect(digestBudget).toBe(summaryBudget);
    expect(locationBudget).toBe(summaryBudget);
    // A large or slow summary backfill must not use up the time the previews and the
    // current place judgments need.
    const order = [
      mocks.runSummariesCurrent,
      mocks.updateMeetingDigests,
      mocks.runLocationsCurrent,
      mocks.runSummariesArchive,
      mocks.runLocationsArchive,
    ].map((mock) => mock.mock.invocationCallOrder[0]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // Previews are composed from the summaries the current phase certified.
    expect(mocks.updateMeetingDigests.mock.calls[0][1]).toBe(
      mocks.preparePaperSummaries.mock.results[0].value.summaries,
    );
  });

  it('keeps publishing when an LLM phase throws', async () => {
    mocks.runSummariesCurrent.mockRejectedValueOnce(new Error('provider down'));
    mocks.runLocationsArchive.mockRejectedValueOnce(new Error('provider down'));

    await runFeedGeneration();

    expect(mocks.runLocationsCurrent).toHaveBeenCalledOnce();
    expect(mocks.writePaperLocationIndex).toHaveBeenCalledOnce();
    expect(mocks.buildAgendaFeed).toHaveBeenCalledOnce();
  });

  it('skips the fetch and PDF extraction and keeps the reconciliation checkpoint for an archive-only run', async () => {
    const originalExtractPdfText = config.extractPdfText;
    try {
      await runFeedGeneration({ skipFetch: true });

      expect(mocks.synchronizeOrganizations).not.toHaveBeenCalled();
      expect(mocks.synchronizeMeetings).not.toHaveBeenCalled();
      expect(mocks.synchronizePapers).not.toHaveBeenCalled();
      expect(mocks.resolveMissingConsultationPapers).not.toHaveBeenCalled();
      expect(config.extractPdfText).toBe(false);
      // No crawl happened, so a due reconciliation must stay due.
      const manifest = mocks.writeJsonToDocs.mock.calls[0][0] as { fullReconciliationAt?: string };
      expect(manifest.fullReconciliationAt).toBeUndefined();
      expect(mocks.writeFullFeed).toHaveBeenCalled();
    } finally {
      config.extractPdfText = originalExtractPdfText;
    }
  });

  it('still builds and persists when a fetch step fails', async () => {
    mocks.synchronizeMeetings.mockRejectedValueOnce(new Error('boom'));

    await expect(runFeedGeneration()).resolves.toBeUndefined();

    // Remaining steps and persistence still run rather than the whole run aborting.
    expect(mocks.synchronizePapers).toHaveBeenCalledOnce();
    expect(mocks.buildAgendaFeed).toHaveBeenCalledOnce();
    expect(mocks.saveToDisk).toHaveBeenCalledOnce();
  });

  it('does not mark reconciliation complete when a forced reconciliation had failures', async () => {
    mocks.synchronizePapers.mockRejectedValueOnce(new Error('boom'));

    await runFeedGeneration({ clearCache: true }); // clearCache forces full reconciliation

    const manifest = mocks.writeJsonToDocs.mock.calls[0]?.[0] as {
      fullReconciliationAt?: string;
    };
    // A failed full reconciliation must not advance the checkpoint, so the next run retries.
    expect(manifest.fullReconciliationAt).toBeUndefined();
  });
});
