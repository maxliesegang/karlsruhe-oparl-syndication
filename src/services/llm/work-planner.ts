import { logger } from '../../logger.js';
import { TIERS } from './priority.js';
import { Job, LlmStepWork, runLlmWorkQueue, WorkOptions } from './work-queue.js';

export function compareJobs(a: Job, b: Job) {
  const tier = TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier);
  if (tier) return tier;
  const task = Number(a.task === 'location-judgment') - Number(b.task === 'location-judgment');
  if (a.tier === 'immediate') {
    if (task) return task;
    if (a.nextSitting !== b.nextSitting)
      return (a.nextSitting ?? Infinity) - (b.nextSitting ?? Infinity);
  }
  if (a.tier === 'horizon' && a.referenced !== b.referenced) return a.referenced ? -1 : 1;
  return b.time - a.time || a.id.localeCompare(b.id, 'en') || task;
}

export async function runWorkPlan(
  jobs: Job[],
  options: WorkOptions,
  previews?: {
    day: Set<string>;
    week: Set<string>;
    generate: (lead: 'day' | 'week') => Promise<void>;
  },
) {
  jobs.sort(compareJobs);
  const run = (batch: Job[]) => runLlmWorkQueue(batch, options);
  for (const tier of TIERS) {
    const group = jobs.filter((job) => job.tier === tier);
    if (group.length)
      logger.info(
        `LLM plan ${tier}: ${group.length} eligible, ${group.filter((j) => j.state === 'missing').length} missing, ${group.filter((j) => j.state === 'invalidated').length} invalidated, ${group.filter((j) => j.state === 'upgrade').length} upgrades.`,
      );
    if (tier !== 'immediate') {
      await run(group);
      continue;
    }
    let summaries = group.filter((job) => job.task === 'paper-summary');
    if (previews) {
      for (const lead of ['day', 'week'] as const) {
        const required = previews[lead];
        await run(summaries.filter((job) => required.has(job.id)));
        summaries = summaries.filter((job) => !required.has(job.id));
        await previews.generate(lead);
      }
    }
    await run(summaries);
    await run(group.filter((job) => job.task !== 'paper-summary'));
  }
}

export async function runLlmStepWork(
  work: LlmStepWork,
  options: WorkOptions & { maximumItems?: number },
) {
  const jobs =
    options.maximumItems === undefined
      ? work.jobs
      : work.jobs.sort(compareJobs).slice(0, options.maximumItems);
  await runWorkPlan(jobs, options);
  work.report();
}
