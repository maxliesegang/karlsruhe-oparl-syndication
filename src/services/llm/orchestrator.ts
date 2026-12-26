import { stores } from '../../store/index.js';
import { generationFailures } from '../../store/failure-store.js';
import { PaperRelationIndex } from '../../paper-relation-contract.js';
import { paperRelevance, promoteReferences } from './relevance.js';
import { runWorkPlan } from './work-planner.js';
import { config } from '../../config.js';
import { logger } from '../../logger.js';
import { createLlmDeadline, LlmRunBudget } from './budget.js';
import { NO_LLM_WORK } from './work-queue.js';
import { Meeting, MeetingDigest, PaperLocationJudgment, PaperSummary } from '../../types/index.js';
import { PaperDistrictIndex } from '../../paper-district-contract.js';
import { PaperSubmitterIndex } from '../../paper-submitter-contract.js';
import { createPaperDistrictResolver } from '../paper-district-index-service.js';
import { createPaperSubmitterResolver } from '../paper-submitter-index-service.js';
import { PaperLocationSource } from '../paper-location-index-service.js';
import { preparePaperSummaries } from '../paper-summary-service.js';
import { preparePaperLocationJudgments } from '../paper-location-judgment-service.js';
import { duePreviewMeetings, updateMeetingDigests } from '../meeting-digest-service.js';
import { LlmProvider, resolveProvider } from './models.js';
import { LlmTaskMetrics } from './metrics.js';

function previewDependencies(meetings: Meeting[]) {
  const ids = new Set<string>();
  for (const meeting of meetings)
    for (const item of meeting.agendaItem ?? []) {
      if (!item.public || !item.number || !item.consultation) continue;
      const paper = stores.papers.getPaperByConsultationId(item.consultation);
      if (paper) ids.add(paper.id);
    }
  return ids;
}

export async function runLlmEnrichment({
  meetings,
  locationSources,
  relationIndex,
  districtIndex,
  submitterIndex,
  enabled,
}: {
  meetings: Meeting[];
  locationSources: PaperLocationSource[];
  relationIndex: PaperRelationIndex;
  districtIndex: PaperDistrictIndex;
  submitterIndex: PaperSubmitterIndex;
  enabled?: boolean;
}): Promise<{
  paperSummaries: Map<string, PaperSummary>;
  meetingDigests: MeetingDigest[];
  locationJudgments: Map<string, PaperLocationJudgment>;
}> {
  const summariesMetrics = new LlmTaskMetrics();
  const locationsMetrics = new LlmTaskMetrics();
  const digestsMetrics = new LlmTaskMetrics();
  let provider: LlmProvider | undefined;
  if (enabled !== false && config.llmApiKey) {
    try {
      provider = resolveProvider();
    } catch (error) {
      logger.warn('Invalid LLM configuration, using cached results.', error);
      enabled = false;
    }
  }
  const budget = new LlmRunBudget({
    deadline: createLlmDeadline(config.llmBudgetMinutes),
    maximumRequests: config.llmMaxRequestsPerRun,
    readUsage: async () =>
      provider?.readUsage?.({ apiKey: config.llmApiKey, baseUrl: config.llmBaseUrl }),
  });
  const now = new Date();
  const latest = new Map<string, number>();
  const upcoming = new Map<string, number>();
  for (const meeting of meetings) {
    const start = Date.parse(meeting.start);
    if (!Number.isFinite(start)) continue;
    for (const item of meeting.agendaItem ?? []) {
      if (!item.public || !item.consultation) continue;
      const paper = stores.papers.getPaperByConsultationId(item.consultation);
      if (!paper) continue;
      latest.set(paper.id, Math.max(latest.get(paper.id) ?? 0, start));
      if (start >= now.getTime())
        upcoming.set(paper.id, Math.min(upcoming.get(paper.id) ?? Infinity, start));
    }
  }
  const relevance = new Map(
    locationSources.map(({ paper }) => [
      paper.id,
      {
        ...paperRelevance(paper, latest.get(paper.id) ?? 0, now),
        nextSitting: upcoming.get(paper.id),
      },
    ]),
  );
  promoteReferences(relevance, relationIndex);
  const options = { enabled, budget, relevance, failures: generationFailures, now: () => now };
  const summaries = failOpen(
    () => preparePaperSummaries(meetings, { ...options, metrics: summariesMetrics }),
    { summaries: new Map<string, PaperSummary>(), work: NO_LLM_WORK },
    'Summary planning failed.',
  );
  const locations = failOpen(
    () => preparePaperLocationJudgments(locationSources, { ...options, metrics: locationsMetrics }),
    { judgments: new Map<string, PaperLocationJudgment>(), work: NO_LLM_WORK },
    'Location planning failed.',
  );
  let meetingDigests: MeetingDigest[] = [];
  const previews = enabled !== false && config.generateMeetingDigests;
  const day = previews ? duePreviewMeetings(meetings, 'day', now) : [];
  const week = previews ? duePreviewMeetings(meetings, 'week', now) : [];
  await runFailOpen(
    () =>
      runWorkPlan([...summaries.work.jobs, ...locations.work.jobs], options, {
        day: previewDependencies(day),
        week: previewDependencies(week),
        generate: async (lead) => {
          // Load the existing preview collection even when no lead is due.
          if (lead === 'day' && !day.length) return;
          if (lead === 'week' && !week.length && day.length) return;
          await runFailOpen(async () => {
            meetingDigests = await updateMeetingDigests(
              lead === 'day' ? day : week,
              summaries.summaries,
              {
                ...options,
                lead,
                enabled: previews,
                metrics: digestsMetrics,
                resolvePaperDistricts: createPaperDistrictResolver(districtIndex),
                resolvePaperSubmitters: createPaperSubmitterResolver(submitterIndex),
              },
            );
          }, 'Meeting digest refresh failed.');
        },
      }),
    'LLM scheduling failed.',
  );
  summaries.work.report();
  locations.work.report();
  logger.info(`LLM requests: ${budget.requests}/${config.llmMaxRequestsPerRun}`);
  summariesMetrics.report('paper-summary');
  digestsMetrics.reportOutage('meeting digest');
  digestsMetrics.report('meeting-digest');
  locationsMetrics.report('location-judgment');
  return {
    paperSummaries: summaries.summaries,
    meetingDigests,
    locationJudgments: locations.judgments,
  };
}

function failOpen<T>(prepare: () => T, fallback: T, message: string): T {
  try {
    return prepare();
  } catch (error) {
    logger.warn(message, error);
    return fallback;
  }
}

async function runFailOpen(run: () => Promise<void>, message: string): Promise<void> {
  try {
    await run();
  } catch (error) {
    logger.warn(message, error);
  }
}
