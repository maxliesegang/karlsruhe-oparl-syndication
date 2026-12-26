import { config } from '../../config.js';
import { recordBasename } from '../../docs-files.js';
import { isSubstantiveDocumentName } from '../../karlsruhe-districts.js';
import type { PaperRelationIndex } from '../../paper-relation-contract.js';
import type { Paper } from '../../types/index.js';
import { isMeetingRecordAttachment } from '../paper-summary-source.js';
import { documentTime } from '../pdf-extraction-policy.js';
import { RelevanceTier, ResultState, workTier } from './priority.js';

export interface PaperRelevance {
  time: number;
  nextSitting?: number;
  tier: RelevanceTier;
  referenced: boolean;
}
export function paperRelevance(paper: Paper, sitting: number, now: Date): PaperRelevance {
  let time = Math.max(sitting, Date.parse(paper.date || paper.created) || 0);
  for (const file of paper.auxiliaryFile ?? []) {
    if (isMeetingRecordAttachment(file.name) || !isSubstantiveDocumentName(file.name ?? ''))
      continue;
    time = Math.max(time, documentTime(file));
  }
  const horizon = new Date(now);
  horizon.setUTCFullYear(now.getUTCFullYear() - config.llmHorizonYears);
  if (horizon.getUTCMonth() !== now.getUTCMonth()) horizon.setUTCDate(0);
  const tier =
    time >= now.getTime() - config.llmImmediateDays * 86400000
      ? 'immediate'
      : time >= horizon.getTime()
        ? 'horizon'
        : 'backlog';
  return { time, tier, referenced: false };
}

// Only original relevance can promote another paper. The relation index also
// contains inverse and inferred links, which must not turn into outgoing citations.
export function promoteReferences(papers: Map<string, PaperRelevance>, index: PaperRelationIndex) {
  const byId = new Map([...papers].map(([id, value]) => [recordBasename(id), value]));
  const targets = new Set<PaperRelevance>();
  for (const [id, paper] of byId) {
    if (paper.tier === 'backlog') continue;
    for (const [related, kinds] of Object.entries(index.papers[id] ?? {})) {
      if (!kinds.some((k) => k === 'cites' || k === 'superordinated' || k === 'subordinated'))
        continue;
      const target = byId.get(related);
      if (target) targets.add(target);
    }
  }
  for (const target of targets) {
    target.referenced = true;
    if (target.tier === 'backlog') target.tier = 'horizon';
  }
}

export function classifyPaper(
  paper: Paper,
  sitting: number,
  now: Date,
  published: boolean,
  stored: boolean,
  relevance?: ReadonlyMap<string, PaperRelevance>,
) {
  const info = relevance?.get(paper.id) ?? paperRelevance(paper, sitting, now);
  const state: ResultState = published ? 'upgrade' : stored ? 'invalidated' : 'missing';
  return { ...info, tier: workTier(info.tier, state), state, id: paper.id };
}
