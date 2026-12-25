import { ExtractedPaperLocation, isJudgeableLocation } from '../paper-locations.js';

const MAXIMUM_CANDIDATES = 30;

/** Publication and the model must agree about which papers need a judgment. */
export function selectLocationCandidates(locations: ExtractedPaperLocation[]) {
  const eligible = locations.filter(isJudgeableLocation);
  const needsModel =
    eligible.length > 1 ||
    eligible.some(({ sources }) => sources.some((source) => source !== 'title'));
  const truncated = needsModel && eligible.length > MAXIMUM_CANDIDATES;
  const candidates = needsModel
    ? eligible
        .sort(
          (a, b) =>
            Number(b.relevance === 'primary') - Number(a.relevance === 'primary') ||
            b.evidenceCount - a.evidenceCount ||
            a.key.localeCompare(b.key, 'en'),
        )
        .slice(0, MAXIMUM_CANDIDATES)
        .sort((a, b) => a.key.localeCompare(b.key, 'en'))
    : [];
  return { eligible, candidates, truncated };
}
