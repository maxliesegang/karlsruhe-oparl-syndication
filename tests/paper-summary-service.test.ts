import { buildPaperSubmitterIndex } from '../src/services/paper-submitter-index-service.js';
import { runLlmEnrichment } from '../src/services/llm/orchestrator.js';
import { resolveProvider } from '../src/services/llm/models.js';
import { completion } from './llm-completion.js';
import { LlmTaskMetrics } from '../src/services/llm/metrics.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import { logger } from '../src/logger.js';
import { PaperSummarizer } from '../src/services/llm/tasks/paper-summarizer.js';
import { LlmRunBudget } from '../src/services/llm/budget.js';
import { updatePaperSummaries } from '../src/services/paper-summary-service.js';
import { stores } from '../src/store/index.js';
import { Meeting, OParlFile, Paper } from '../src/types/index.js';

const originalExtractPdfText = config.extractPdfText;

const file: OParlFile = {
  id: 'https://example.test/files/summary-1',
  type: 'File',
  name: 'Beschlussvorlage.pdf',
  fileName: 'beschlussvorlage.pdf',
  mimeType: 'application/pdf',
  date: '2026-07-01',
  accessUrl: 'https://example.test/files/summary-1',
  downloadUrl: 'https://example.test/files/summary-1/download',
  created: '2026-07-01T00:00:00Z',
  modified: '2026-07-02T00:00:00Z',
};

const consultationId = 'https://example.test/consultations/summary-1';
const paper: Paper = {
  id: 'https://example.test/papers/summary-1',
  type: 'Paper',
  body: 'https://example.test/bodies/1',
  name: 'Umbau des Marktplatzes',
  reference: '2026/42',
  date: '2026-07-01',
  paperType: 'Beschlussvorlage',
  auxiliaryFile: [file],
  underDirectionOf: [],
  consultation: [
    {
      id: consultationId,
      type: 'Consultation',
      agendaItem: 'https://example.test/agendaItems/summary-1',
      meeting: 'https://example.test/meetings/summary-1',
      organization: [],
      role: 'beratend',
      created: '2026-07-01T00:00:00Z',
      modified: '2026-07-01T00:00:00Z',
    },
  ],
  created: '2026-07-01T00:00:00Z',
  modified: '2026-07-02T00:00:00Z',
};

const meeting: Meeting = {
  id: 'https://example.test/meetings/summary-1',
  type: 'Meeting',
  name: 'Gemeinderat',
  start: '2026-08-01T10:00:00Z',
  end: '2026-08-01T12:00:00Z',
  location: {} as Meeting['location'],
  organization: [],
  created: '2026-07-01T00:00:00Z',
  modified: '2026-07-02T00:00:00Z',
  agendaItem: [
    {
      id: 'https://example.test/agendaItems/summary-1',
      type: 'AgendaItem',
      meeting: 'https://example.test/meetings/summary-1',
      number: '1',
      order: 1,
      name: 'Umbau des Marktplatzes',
      public: true,
      consultation: consultationId,
      created: '2026-07-01T00:00:00Z',
      modified: '2026-07-02T00:00:00Z',
    },
  ],
};

function addCurrentText(text: string): void {
  stores.fileContents.add({
    id: file.id,
    downloadUrl: file.downloadUrl,
    fileModified: file.modified,
    lastModifiedExtractedDate: file.modified,
    extractedText: text,
  });
}

const archivePaperId = 'https://example.test/papers/summary-archive';

/** A second public paper, consulted at one sitting, with its own dated attachment. */
function addArchivePaper({
  paperDate,
  sittingStart,
}: {
  paperDate: string;
  sittingStart: string;
}): Meeting {
  const archiveConsultationId = 'https://example.test/consultations/summary-archive';
  const archiveAgendaItemId = 'https://example.test/agendaItems/summary-archive';
  const archiveMeetingId = 'https://example.test/meetings/summary-archive';
  stores.papers.add({
    ...structuredClone(paper),
    auxiliaryFile: [{ ...file, id: file.id + '-archive', date: paperDate, modified: paperDate }],
    id: archivePaperId,
    name: 'Sanierung der Stadthalle',
    reference: '2024/7',
    date: paperDate,
    consultation: [
      {
        ...structuredClone(paper.consultation![0]),
        id: archiveConsultationId,
        agendaItem: archiveAgendaItemId,
        meeting: archiveMeetingId,
      },
    ],
  });
  stores.fileContents.add({
    ...stores.fileContents.getById(file.id)!,
    id: file.id + '-archive',
    fileModified: paperDate,
    lastModifiedExtractedDate: paperDate,
  });
  return {
    ...structuredClone(meeting),
    id: archiveMeetingId,
    start: sittingStart,
    end: sittingStart,
    agendaItem: [
      {
        ...structuredClone(meeting.agendaItem![0]),
        id: archiveAgendaItemId,
        meeting: archiveMeetingId,
        name: 'Sanierung der Stadthalle',
        consultation: archiveConsultationId,
      },
    ],
  };
}

describe('paper summary service', () => {
  beforeEach(() => {
    stores.clear();
    config.extractPdfText = false;
    stores.papers.add(structuredClone(paper));
    addCurrentText('Die Verwaltung schlägt einen Umbau für 2 Millionen Euro vor.');
  });

  afterEach(() => {
    stores.clear();
    config.extractPdfText = originalExtractPdfText;
  });

  it('resumes weekly previews after the day preview and summaries spend the shared cap', async () => {
    const original = { ...config };
    const sessions: string[] = [];
    const week = addArchivePaper({ paperDate: '2019-01-01', sittingStart: '2026-08-07T10:00:00Z' });
    const input = {
      meetings: [week, meeting],
      locationSources: stores.papers.getAll().map((paper) => ({
        paper,
        attachments: [],
        extraction: {
          sourceHash: 'test',
          titleCandidates: [],
          locations: [],
          selectedFiles: [],
          skippedFiles: [],
        },
      })),
      relationIndex: { version: 1 as const, papers: {} },
      districtIndex: { version: 5 as const, classifierVersion: 5, districts: [], papers: {} },
      submitterIndex: buildPaperSubmitterIndex(),
      enabled: true,
    };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-07-31T12:00:00Z'));
    Object.assign(config, {
      llmProvider: 'opencode',
      llmApiKey: 'test',
      generateMeetingDigests: true,
      llmMaxRequestsPerRun: 3,
    });
    const usage = vi
      .spyOn(resolveProvider(), 'readUsage')
      .mockResolvedValue({ windows: [{ id: 'burst', type: 'burst', usagePercent: 0 }] });
    vi.stubGlobal('fetch', async (_input: unknown, init: RequestInit) => {
      const session = new Headers(init.headers).get('x-opencode-session')!;
      sessions.push(session);
      return completion(
        JSON.stringify(
          session.startsWith('karlsruhe-paper-')
            ? { summary: 'Die Vorlage betrifft den Marktplatz.', keyPoints: [] }
            : {
                overview: 'Die Sitzung behandelt den Umbau.',
                highlights: ['TOP 1: Umbau des Marktplatzes.'],
              },
        ),
      );
    });
    try {
      const first = await runLlmEnrichment(input);
      expect(sessions).toEqual([
        'karlsruhe-paper-summary-1',
        'karlsruhe-meeting-summary-1-day',
        'karlsruhe-paper-summary-archive',
      ]);
      expect(first.meetingDigests.map((item) => item.lead)).toEqual(['day']);
      const second = await runLlmEnrichment(input);
      expect(sessions.slice(3)).toEqual(['karlsruhe-meeting-summary-archive-week']);
      expect(second.meetingDigests).toHaveLength(2);
      await runLlmEnrichment(input);
      expect(sessions).toHaveLength(4);
      expect(usage).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      usage.mockRestore();
      Object.assign(config, original);
    }
  });

  it('reuses a content-addressed summary across provider and model changes', async () => {
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung schlägt den Umbau des Marktplatzes vor.',
      keyPoints: ['Kosten: 2 Millionen Euro'],
    });
    const summarizer: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize,
    };
    const options = {
      enabled: true,
      summarizer,
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      now: () => new Date('2026-08-02T00:00:00Z'),
    };

    const generated = await updatePaperSummaries([meeting], options);
    const reused = await updatePaperSummaries([meeting], {
      ...options,
      summarizer: { ...summarizer, providerName: 'another-provider', model: 'new-model' },
    });

    expect(summarize).toHaveBeenCalledOnce();
    expect(generated.get(paper.id)).toMatchObject({
      provider: 'test-provider',
      model: 'test-model',
      promptVersion: 'test-v1',
    });
    expect(reused.get(paper.id)).toEqual(generated.get(paper.id));
    expect(summarize.mock.calls[0]?.[0].contextText).toContain('BETEILIGTE GREMIEN');
    expect(summarize.mock.calls[0]?.[0].sessionId).toBe('karlsruhe-paper-summary-1');
  });

  it('defers a real chunked summary at the deadline without storing partial text or alarming', async () => {
    addCurrentText('Weitere Ausführungen. '.repeat(65));
    const deadline = new Date(Date.now() + 60000);
    const metrics = new LlmTaskMetrics();
    const fetch = vi.fn(async () => {
      deadline.setTime(0);
      return completion(
        JSON.stringify({ summary: 'Die Vorlage betrifft den Marktplatz.', keyPoints: [] }),
      );
    });
    const alarm = vi.spyOn(logger, 'error');
    vi.stubGlobal('fetch', fetch);
    try {
      const current = await updatePaperSummaries([meeting], {
        enabled: true,
        apiKey: 'test',
        maximumInputCharacters: 400,
        metrics,
        budget: new LlmRunBudget({ deadline }),
      });
      expect(fetch).toHaveBeenCalledOnce();
      expect(current.size).toBe(0);
      expect(stores.paperSummaries.getById(paper.id)).toBeUndefined();
      expect(alarm).not.toHaveBeenCalled();
      expect(metrics).toMatchObject({ succeeded: 0, failed: 0, deferred: 1, requests: 1 });
    } finally {
      vi.unstubAllGlobals();
      alarm.mockRestore();
    }
  });

  it('honors --model in the targeted CLI without trying a configured fallback', async () => {
    const originalArgs = process.argv;
    const originalKey = config.llmApiKey;
    const load = vi.spyOn(stores, 'loadFromDisk').mockResolvedValue();
    const meetings = vi.spyOn(stores.meetings, 'getAll').mockReturnValue([meeting]);
    const save = vi.spyOn(stores.paperSummaries, 'saveToDisk').mockResolvedValue();
    const models: string[] = [];
    vi.stubGlobal('fetch', async (_input: unknown, init: RequestInit) => {
      models.push(JSON.parse(String(init.body)).model);
      return completion('');
    });
    try {
      config.llmApiKey = 'test';
      process.argv = ['node', 'summarize', '--paper', 'summary-1', '--model', 'chosen'];
      await expect(import('../src/summarize-paper.js')).rejects.toThrow();
      expect(models).toEqual(['chosen', 'chosen', 'chosen']);
      expect(save).not.toHaveBeenCalled();
    } finally {
      process.argv = originalArgs;
      config.llmApiKey = originalKey;
      vi.unstubAllGlobals();
      load.mockRestore();
      meetings.mockRestore();
      save.mockRestore();
    }
  });

  it('sends one stable session id for every chunk and the corrective retry', async () => {
    addCurrentText(
      `Die Verwaltung schlägt einen Umbau für 2 Millionen Euro vor. ${'Weitere Ausführungen. '.repeat(60)}`,
    );
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({ summary: 'Teil eins kostet 7.889 Euro.', keyPoints: [] })
      .mockResolvedValue({ summary: 'Die Verwaltung schlägt einen Umbau vor.', keyPoints: [] });
    const summarizer: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize,
    };

    await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer,
      promptVersion: 'test-v3',
      maximumItems: 10,
      maximumInputCharacters: 400,
      concurrency: 1,
    });

    const sessionIds = summarize.mock.calls.map((call) => call[0].sessionId as string);
    expect(sessionIds.length).toBeGreaterThan(2);
    expect(new Set(sessionIds)).toEqual(new Set(['karlsruhe-paper-summary-1']));
  });

  it('does not spend a model call when a public consultation result arrives', async () => {
    const resultMeeting = structuredClone(meeting);
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung schlägt den Umbau des Marktplatzes vor.',
      keyPoints: [],
    });
    const options = {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    };

    await updatePaperSummaries([resultMeeting], options);
    resultMeeting.agendaItem[0].result = 'einstimmig beschlossen';
    resultMeeting.agendaItem[0].modified = '2026-08-02T00:00:00Z';
    const refreshed = await updatePaperSummaries([resultMeeting], options);

    // A summary describes the paper, so the outcome cannot invalidate it. The feed
    // renders `agendaItem.result` per sitting instead.
    expect(summarize).toHaveBeenCalledOnce();
    expect(summarize.mock.calls[0]?.[0].contextText).not.toContain('einstimmig beschlossen');
    expect(refreshed.get(paper.id)?.summary).toContain('schlägt den Umbau');
  });

  it('summarizes papers whose latest sitting is in the window before archive backfill', async () => {
    // The window paper is old but back on a recent agenda; the archive paper is
    // newer but was last discussed long ago. The sitting decides, not the paper date.
    stores.papers.add({ ...structuredClone(paper), date: '2023-01-01' });
    const archiveMeeting = addArchivePaper({
      paperDate: '2026-07-01',
      sittingStart: '2024-03-01T10:00:00Z',
    });
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const options = {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 1,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      now: () => new Date('2026-08-02T00:00:00Z'),
    };

    const first = await updatePaperSummaries([meeting, archiveMeeting], options);
    expect(summarize).toHaveBeenCalledOnce();
    expect([...first.keys()]).toEqual([paper.id]);

    // Capacity left over in a later run backfills the archive.
    const second = await updatePaperSummaries([meeting, archiveMeeting], options);
    expect(summarize).toHaveBeenCalledTimes(2);
    expect(second.has(archivePaperId)).toBe(true);
  });

  it('fills old papers without a historical cutoff', async () => {
    const old = addArchivePaper({ paperDate: '2010-03-01', sittingStart: '2010-04-04T10:00:00Z' });
    const summarize = vi
      .fn()
      .mockResolvedValue({ summary: 'Die Vorlage betrifft den Marktplatz.', keyPoints: [] });
    const result = await updatePaperSummaries([old], {
      enabled: true,
      summarizer: { providerName: 'test', model: 'test', summarize },
    });
    expect(result.has(archivePaperId)).toBe(true);
  });

  it('pauses all tiers when usage is unavailable', async () => {
    const archiveMeeting = addArchivePaper({
      paperDate: '2024-01-01',
      sittingStart: '2024-03-01T10:00:00Z',
    });
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const current = await updatePaperSummaries([meeting, archiveMeeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 2,
      now: () => new Date('2026-08-02T00:00:00Z'),
      // Unknown usage: the endpoint failed or changed shape.
      budget: new LlmRunBudget({ readUsage: async () => undefined }),
    });

    expect(summarize).not.toHaveBeenCalled();
    expect(current.has(paper.id)).toBe(false);
    expect(current.has(archivePaperId)).toBe(false);
  });

  it('starts no request at all once a usage window is exhausted', async () => {
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const readUsage = vi.fn().mockResolvedValue({
      windows: [{ type: 'burst', id: 'rolling', usagePercent: 100 }],
    });
    await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      budget: new LlmRunBudget({ readUsage }),
    });

    expect(readUsage).toHaveBeenCalledOnce();
    expect(summarize).not.toHaveBeenCalled();
  });

  it('keeps publishing a summary above the minimum version and upgrades it', async () => {
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const options = {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      minimumPromptVersion: 'test-v1',
    };
    await updatePaperSummaries([meeting], { ...options, promptVersion: 'test-v1' });

    // A style bump to v2: until the upgrade runs, the v1 text stays visible.
    const beforeUpgrade = await updatePaperSummaries([meeting], {
      ...options,
      promptVersion: 'test-v2',
      enabled: false,
    });
    expect(beforeUpgrade.get(paper.id)?.promptVersion).toBe('test-v1');

    const afterUpgrade = await updatePaperSummaries([meeting], {
      ...options,
      promptVersion: 'test-v2',
    });
    expect(summarize).toHaveBeenCalledTimes(2);
    expect(afterUpgrade.get(paper.id)?.promptVersion).toBe('test-v2');
  });

  it('withdraws a summary below the minimum version at once', async () => {
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const options = {
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    };
    await updatePaperSummaries([meeting], { ...options, enabled: true, promptVersion: 'test-v1' });

    // A correctness bump raises the minimum past v1: nothing is published until regenerated.
    const current = await updatePaperSummaries([meeting], {
      ...options,
      enabled: false,
      promptVersion: 'test-v3',
      minimumPromptVersion: 'test-v2',
    });
    expect(current.has(paper.id)).toBe(false);
    expect(stores.paperSummaries.getById(paper.id)?.promptVersion).toBe('test-v1');
  });

  it('starts no request once the LLM deadline has passed and keeps cached summaries', async () => {
    const summarize = vi.fn().mockResolvedValue({ summary: 'Zusammenfassung.', keyPoints: [] });
    const options = {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    };
    await updatePaperSummaries([meeting], { ...options, promptVersion: 'test-v0' });
    summarize.mockClear();

    const current = await updatePaperSummaries([meeting], {
      ...options,
      budget: new LlmRunBudget({ deadline: new Date(Date.now() - 1) }),
    });

    expect(summarize).not.toHaveBeenCalled();
    // The test-v0 record is not current for test-v1, so nothing is published; the
    // stored record is kept for the next run rather than removed.
    expect(current.has(paper.id)).toBe(false);
    expect(stores.paperSummaries.getById(paper.id)?.promptVersion).toBe('test-v0');
  });

  it('regenerates an explicitly selected older paper', async () => {
    stores.papers.add({ ...structuredClone(paper), date: '2023-08-10' });
    const summarize = vi
      .fn()
      .mockResolvedValue({ summary: 'Gezielte Zusammenfassung.', keyPoints: [] });
    const summarizer: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'selected-model',
      summarize,
    };
    const options = {
      enabled: true,
      summarizer,
      promptVersion: 'test-v1',
      maximumItems: 1,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      paperIds: new Set([paper.id]),
      regenerate: true,
    };

    await updatePaperSummaries([meeting], options);
    await updatePaperSummaries([meeting], options);

    expect(summarize).toHaveBeenCalledTimes(2);
    expect(stores.paperSummaries.getById(paper.id)?.model).toBe('selected-model');
  });

  it('does not publish a stale cache entry when regeneration fails', async () => {
    const successful: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize: vi.fn().mockResolvedValue({ summary: 'Alte Zusammenfassung.', keyPoints: [] }),
    };
    const options = {
      enabled: true,
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    };
    await updatePaperSummaries([meeting], { ...options, summarizer: successful });
    const cached = stores.paperSummaries.getById(paper.id);

    addCurrentText('Der Inhalt wurde grundlegend geändert.');
    const failing: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize: vi.fn().mockRejectedValue(new Error('temporarily unavailable')),
    };
    const current = await updatePaperSummaries([meeting], { ...options, summarizer: failing });

    expect(current.has(paper.id)).toBe(false);
    expect(stores.paperSummaries.getById(paper.id)).toEqual(cached);
  });

  it('drops a summary that breaks the published format without failing the run', async () => {
    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
      summarizer: {
        providerName: 'test-provider',
        model: 'test-model',
        summarize: vi.fn().mockResolvedValue({ summary: ' ', keyPoints: [] }),
      },
    });
    expect(current.has(paper.id)).toBe(false);
    expect(stores.paperSummaries.getById(paper.id)).toBeUndefined();
  });

  it('stamps the model a summarizer reports instead of its primary one', async () => {
    // What a fallback to a second model produces; the record must not claim the
    // configured model wrote it.
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung schl\u00e4gt den Umbau vor.',
      keyPoints: [],
      provider: 'opencode-go',
      model: 'mimo-v2.5',
    });

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'glm-5.3-flash', summarize },
      promptVersion: 'test-v4',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(current.get(paper.id)).toMatchObject({
      provider: 'opencode-go',
      model: 'mimo-v2.5',
    });
  });

  it('publishes no key points for a source too thin to have details beyond the summary', async () => {
    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: {
        providerName: 'test-provider',
        model: 'test-model',
        summarize: vi.fn().mockResolvedValue({
          summary: 'Die Verwaltung schlägt einen Umbau für 2 Millionen Euro vor.',
          keyPoints: ['Die Vorlage stammt von der Verwaltung.'],
        }),
      },
      promptVersion: 'test-v6',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(current.get(paper.id)?.keyPoints).toEqual([]);
  });

  it('warns when the fallback model writes a large share of a run', async () => {
    // Three papers on one agenda, each answered by the fallback rather than the
    // primary model — what glm-5.3-flash produced for weeks without a trace.
    const papers = [1, 2, 3].map((index) => {
      const paperFile = { ...file, id: `${file.id}-${index}` };
      stores.fileContents.add({
        id: paperFile.id,
        downloadUrl: paperFile.downloadUrl,
        fileModified: paperFile.modified,
        lastModifiedExtractedDate: paperFile.modified,
        extractedText: `Die Verwaltung schlägt Maßnahme ${index} vor.`,
      });
      return {
        ...structuredClone(paper),
        id: `${paper.id}-${index}`,
        auxiliaryFile: [paperFile],
        consultation: [{ ...paper.consultation![0], id: `${consultationId}-${index}` }],
      };
    });
    for (const added of papers) stores.papers.add(added);
    const busyMeeting: Meeting = {
      ...meeting,
      agendaItem: papers.map((added, index) => ({
        ...meeting.agendaItem![0],
        id: `${meeting.agendaItem![0].id}-${index}`,
        consultation: added.consultation![0].id,
      })),
    };
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

    await updatePaperSummaries([busyMeeting], {
      enabled: true,
      summarizer: {
        providerName: 'test-provider',
        model: 'primary-model',
        summarize: vi.fn().mockResolvedValue({
          summary: 'Die Verwaltung schlägt eine Maßnahme vor.',
          keyPoints: [],
          model: 'fallback-model',
        }),
      },
      promptVersion: 'test-v5',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('3 of 3 paper summaries'));
    warn.mockRestore();
  });

  it('retries once when a generated number is absent from the source', async () => {
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({
        summary: 'Der Umbau kostet insgesamt 7.889 Euro.',
        keyPoints: [],
      })
      .mockResolvedValueOnce({
        summary: 'Die Verwaltung schlägt einen Umbau vor.',
        keyPoints: ['Genannt werden 2 Millionen Euro.'],
      });
    const summarizer: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize,
    };

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer,
      promptVersion: 'test-v2',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(summarize).toHaveBeenCalledTimes(2);
    expect(summarize.mock.calls[1]?.[0]).toMatchObject({
      numericLiteralsToCorrect: ['7.889'],
    });
    expect(current.get(paper.id)?.summary).toBe('Die Verwaltung schlägt einen Umbau vor.');
  });

  it('does not cache a summary when its corrective retry remains ungrounded', async () => {
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({ summary: 'Es entstehen Kosten von 7.889 Euro.', keyPoints: [] })
      .mockResolvedValueOnce({ summary: 'Es entstehen Kosten von 8.000 Euro.', keyPoints: [] });
    const summarizer: PaperSummarizer = {
      providerName: 'test-provider',
      model: 'test-model',
      summarize,
    };

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer,
      promptVersion: 'test-v2',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(summarize).toHaveBeenCalledTimes(2);
    expect(current.has(paper.id)).toBe(false);
    expect(stores.paperSummaries.getById(paper.id)).toBeUndefined();
  });

  it('retries once when a summary refers to numbered paper items', async () => {
    const summarize = vi
      .fn()
      .mockResolvedValueOnce({
        summary: 'Die Verwaltung empfiehlt, Ziffer 2 abzulehnen.',
        keyPoints: [],
      })
      .mockResolvedValueOnce({
        summary: 'Die Verwaltung empfiehlt, den Umbau abzulehnen.',
        keyPoints: [],
      });

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v2',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(summarize).toHaveBeenCalledTimes(2);
    expect(summarize.mock.calls[1]?.[0]).toMatchObject({ itemReferencesToCorrect: ['Ziffer 2'] });
    expect(summarize.mock.calls[1]?.[0]).not.toHaveProperty('numericLiteralsToCorrect');
    expect(current.get(paper.id)?.summary).toBe('Die Verwaltung empfiehlt, den Umbau abzulehnen.');
  });

  it('keeps a summary whose corrective retry still refers to numbered items', async () => {
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung empfiehlt, Ziffer 2 abzulehnen.',
      keyPoints: [],
    });

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v2',
      maximumItems: 10,
      maximumInputCharacters: 100_000,
      concurrency: 1,
    });

    expect(summarize).toHaveBeenCalledTimes(2);
    expect(current.get(paper.id)?.summary).toBe('Die Verwaltung empfiehlt, Ziffer 2 abzulehnen.');
  });
});

describe('paper summary key point sources', () => {
  // Over THIN_SOURCE_MAXIMUM_CHARACTERS, so key points are kept.
  const filler = 'Weitere Ausführungen zur Gestaltung des Platzes. '.repeat(25);
  const text = [
    'Die Verwaltung schlägt vor, den Marktplatz bis Ende 2027 umzubauen.',
    filler,
    '-- 1 of 2 --',
    'Die Kosten des Umbaus betragen nach aktueller Schätzung 2 Millionen Euro.',
    '-- 2 of 2 --',
  ].join('\n');
  const options = {
    enabled: true,
    promptVersion: 'test-v1',
    maximumItems: 10,
    maximumInputCharacters: 100_000,
    concurrency: 1,
  };

  beforeEach(() => {
    stores.clear();
    config.extractPdfText = false;
    stores.papers.add(structuredClone(paper));
    addCurrentText(text);
  });

  afterEach(() => {
    stores.clear();
    config.extractPdfText = originalExtractPdfText;
  });

  it('links each key point to the file and page its quote was found on', async () => {
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung schlägt den Umbau des Marktplatzes vor.',
      keyPoints: ['Der Umbau soll 2 Millionen Euro kosten.', 'Der Platz erhält neue Bänke.'],
      keyPointQuotes: [
        'Die Kosten des Umbaus betragen nach aktueller Schätzung 2 Millionen Euro.',
        'Auf dem Platz werden zwölf neue Bänke aufgestellt und beleuchtet.',
      ],
    });

    const current = await updatePaperSummaries([meeting], {
      ...options,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
    });

    const summary = current.get(paper.id)!;
    // The published key points stay plain strings; sources sit beside them.
    expect(summary.keyPoints).toEqual([
      'Der Umbau soll 2 Millionen Euro kosten.',
      'Der Platz erhält neue Bänke.',
    ]);
    expect(summary.keyPointSources).toEqual([
      {
        file: file.id,
        page: 2,
        quote: 'Die Kosten des Umbaus betragen nach aktueller Schätzung 2 Millionen Euro',
      },
      // An invented quote gets no link rather than a wrong one.
      null,
    ]);
    expect(summary).not.toHaveProperty('keyPointQuotes');
  });

  it('leaves the field out when no quote could be located', async () => {
    const summarize = vi.fn().mockResolvedValue({
      summary: 'Die Verwaltung schlägt den Umbau des Marktplatzes vor.',
      keyPoints: ['Der Umbau soll 2 Millionen Euro kosten.'],
    });

    const current = await updatePaperSummaries([meeting], {
      ...options,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
    });

    expect(current.get(paper.id)).not.toHaveProperty('keyPointSources');
  });

  it('carries chunk quotes through the reduction so a chunked paper still links', async () => {
    const quote = 'Die Kosten des Umbaus betragen nach aktueller Schätzung 2 Millionen Euro.';
    const summarize = vi.fn().mockImplementation(async (request) =>
      request.partial
        ? {
            summary: 'Die Verwaltung schlägt den Umbau des Marktplatzes vor.',
            keyPoints: ['Der Umbau ist nach aktueller Schätzung teuer.'],
            // The prompt tells the model to pass the chunk's Beleg on unchanged.
            keyPointQuotes: [quote],
          }
        : {
            summary: 'Teil der Vorlage.',
            keyPoints: ['Der Umbau ist nach aktueller Schätzung teuer.'],
            keyPointQuotes: [quote],
          },
    );

    const current = await updatePaperSummaries([meeting], {
      ...options,
      // Two chunks; their partials fit one reduction request.
      maximumInputCharacters: 1000,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
    });

    const reduction = summarize.mock.calls.find(([request]) => request.partial)?.[0];
    expect(reduction?.sourceText).toContain(
      `- Der Umbau ist nach aktueller Schätzung teuer. (Beleg: „${quote}“)`,
    );
    expect(current.get(paper.id)?.keyPointSources?.[0]).toMatchObject({ file: file.id, page: 2 });
  });
});

describe('paper summary reduction', () => {
  beforeEach(() => {
    stores.clear();
    config.extractPdfText = false;
    stores.papers.add(structuredClone(paper));
    addCurrentText(
      `Die Verwaltung schlägt einen Umbau vor. ${'Weitere Ausführungen. '.repeat(60)}`,
    );
  });

  afterEach(() => {
    stores.clear();
    config.extractPdfText = originalExtractPdfText;
  });

  it('fails the paper instead of looping when a reduction level cannot shrink', async () => {
    // Every partial is longer than half the limit, so no two fit one request.
    const summarize = vi.fn().mockResolvedValue({
      summary: `Die Verwaltung schlägt einen Umbau vor. ${'Mehr Text. '.repeat(25)}`,
      keyPoints: [],
    });

    const current = await updatePaperSummaries([meeting], {
      enabled: true,
      summarizer: { providerName: 'test-provider', model: 'test-model', summarize },
      promptVersion: 'test-v1',
      maximumItems: 10,
      maximumInputCharacters: 400,
      concurrency: 1,
    });

    expect(current.has(paper.id)).toBe(false);
    expect(summarize.mock.calls.length).toBeLessThan(10);
  });
});
