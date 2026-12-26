import type { Commit, Deal } from './db/types';
import { reliefRate } from './domain';
import { heldFrom } from './closing';

/** Tax years run 6 April to 5 April. "2025/26" = 6 Apr 2025 to 5 Apr 2026. */
export const taxYearOf = (iso: string) => { const y = Number(iso.slice(0, 4)), md = iso.slice(5, 10); const start = md >= '04-06' ? y : y - 1; return `${start}/${String((start + 1) % 100).padStart(2, '0')}`; };
export const taxYearRange = (ty: string) => { const s = Number(ty.slice(0, 4)); return { from: `${s}-04-06`, to: `${s + 1}-04-05` }; };

export type PackRow = { company: string; scheme: string; date: string; amount: number; rate: number; relief: number; funds: boolean; cert: boolean; claimed: boolean };
/** One investor's SEIS/EIS position for a tax year: committed money only, by share issue date, with relief worked out at the headline rate. */
export function taxPack(userId: string, commits: Commit[], deals: Deal[], ty: string) {
  const { from, to } = taxYearRange(ty);
  const rows: PackRow[] = commits.filter((c) => c.userId === userId && c.type === 'hard' && heldFrom(c) >= from && heldFrom(c) <= to).flatMap((c) => {
    const d = deals.find((x) => x.id === c.dealId);
    if (!d) return [];
    const rate = reliefRate(d);
    return [{ company: d.company, scheme: rate === 0.5 ? 'SEIS' : rate === 0.3 ? 'EIS' : 'No relief', date: heldFrom(c), amount: c.amount, rate, relief: Math.round(c.amount * rate), funds: !!c.funds, cert: !!c.cert, claimed: !!c.claimed }];
  }).sort((a, b) => a.date.localeCompare(b.date));
  const seis = rows.filter((r) => r.scheme === 'SEIS'), eis = rows.filter((r) => r.scheme === 'EIS');
  const sum = (rs: PackRow[], k: 'amount' | 'relief') => rs.reduce((a, r) => a + r[k], 0);
  return { rows, from, to, seis: { amount: sum(seis, 'amount'), relief: sum(seis, 'relief') }, eis: { amount: sum(eis, 'amount'), relief: sum(eis, 'relief') }, missingCerts: rows.filter((r) => r.rate && !r.cert).length };
}
/** Tax years the investor has commitments in, newest first, always including the current one. */
export function packYears(userId: string, commits: Commit[], todayIso: string) {
  const ys = new Set([taxYearOf(todayIso), ...commits.filter((c) => c.userId === userId && c.type === 'hard').map((c) => taxYearOf(heldFrom(c)))]);
  return [...ys].sort().reverse();
}
