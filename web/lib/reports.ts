import 'server-only';
import { db } from './db';
import { dealStats } from './domain';

export const REPORTS = { activity: 'Monthly activity', deals: 'Deal performance', investors: 'Investor activity' } as const;
export type ReportType = keyof typeof REPORTS;
export type Cell = string | number;

/** Builds a report table. Header names starting with £ hold money; % hold percentages. */
export async function buildReport(type: ReportType, months: number): Promise<{ head: string[]; rows: Cell[][] }> {
  const d = db();
  const [users, deals, ndas, commits, views] = await Promise.all([d.list('users'), d.list('deals'), d.list('ndas'), d.list('commits'), d.list('views')]);
  const ms = [...Array(months)].map((_, i) => { const x = new Date(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - (months - 1) + i); return x.toISOString().slice(0, 7); });
  const from = ms[0]!;
  const inM = (at: string, m: string) => at.startsWith(m);
  if (type === 'activity') return { head: ['Month', 'New members', 'New deals', 'NDAs', '£Soft-circled', '£Committed'], rows: ms.map((m) => [
    new Date(m + '-01T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), users.filter((u) => inM(u.createdAt, m)).length, deals.filter((x) => inM(x.createdAt, m)).length, ndas.filter((n) => inM(n.createdAt, m)).length,
    commits.filter((c) => c.type === 'soft' && inM(c.createdAt, m)).reduce((a, c) => a + c.amount, 0), commits.filter((c) => c.type === 'hard' && inM(c.createdAt, m)).reduce((a, c) => a + c.amount, 0)]) };
  if (type === 'deals') return { head: ['Deal', 'Status', '£Raising', 'NDAs in period', '£Soft-circled', '£Committed', '%Of round'], rows: deals.filter((x) => x.status !== 'draft').map((x) => { const s = dealStats(x, commits); return [x.company, x.status, x.round, ndas.filter((n) => n.dealId === x.id && n.createdAt >= from).length, s.soft, s.hard, Math.round(s.round ? (s.hard / s.round) * 100 : 0)]; }) };
  const nm = new Map(users.map((u) => [u.id, u.name]));
  return { head: ['Investor', 'Organisation', 'Relationship manager', 'NDAs in period', '£Committed in period', 'Last active'], rows: users.filter((u) => u.role === 'investor').map((u) => {
    const n = ndas.filter((x) => x.userId === u.id && x.createdAt >= from), c = commits.filter((x) => x.userId === u.id && x.type === 'hard' && x.createdAt >= from);
    const last = [...n.map((x) => x.createdAt), ...c.map((x) => x.createdAt), ...views.filter((v) => v.userId === u.id).map((v) => v.last)].sort().pop() ?? '';
    return [u.name, u.org, u.irmId ? nm.get(u.irmId) ?? '' : '', n.length, c.reduce((a, x) => a + x.amount, 0), last.slice(0, 10)];
  }).sort((a, b) => Number(b[4]) - Number(a[4])) };
}

/** CSV with every cell quoted, and formula-looking text neutralised so spreadsheets don't run it. */
export function toCsv(head: string[], rows: Cell[][]): string {
  const q = (v: Cell) => { let s = String(v); if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return [head.map((h) => q(h.replace(/^[£%]/, ''))).join(','), ...rows.map((r) => r.map(q).join(','))].join('\r\n');
}
