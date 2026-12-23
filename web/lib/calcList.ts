import type { Role } from './db/types';

/** Which calculator each role gets. Dealflo's fee appears only in the team's SeedLegals model. */
export const CALCS = {
  raise: { title: 'Raise calculator', sub: 'What a round brings in against your package fee, and what that money would take to earn as profit.', roles: ['founder', 'irm'] as Role[], icon: 'chart' },
  earnings: { title: 'Earnings calculator', sub: 'What your introductions and founder packages could earn in a year, with carry from exits shown separately.', roles: ['dealmaker', 'irm'] as Role[], icon: 'coins' },
  returns: { title: 'Returns and tax relief', sub: 'One investment with SEIS or EIS relief: what it costs you after relief, a hypothetical exit, the total-loss case, and cash in savings instead.', roles: ['investor', 'irm'] as Role[], icon: 'percent' },
  portfolio: { title: 'Spreading your money', sub: 'How backing several start-ups changes the outcome when most fail and a few do well. You set the outcomes.', roles: ['investor', 'irm'] as Role[], icon: 'pie' },
} as const;
export type CalcKind = keyof typeof CALCS;
