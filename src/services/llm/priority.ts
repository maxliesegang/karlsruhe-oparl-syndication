export const TIERS = ['immediate', 'horizon', 'backlog', 'maintenance'] as const;
export type Tier = (typeof TIERS)[number];
export type RelevanceTier = Exclude<Tier, 'maintenance'>;
export type ResultState = 'missing' | 'invalidated' | 'upgrade';

const demoted: Record<RelevanceTier, Tier> = {
  immediate: 'horizon',
  horizon: 'backlog',
  backlog: 'maintenance',
};
export function workTier(tier: RelevanceTier, state: ResultState): Tier {
  return state === 'upgrade' ? demoted[tier] : tier;
}
