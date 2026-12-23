// Deal facts: reading the founder's form, turning accounts into a revenue series, and the numbers the charts need. Pure functions.
import type { DealFacts, Rec } from './db/types';

export const REVENUE_KINDS = ['Revenue', 'Annual recurring revenue', 'Monthly recurring revenue', 'Sales'] as const;
const clean = (s: string, max: number) => s.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const rows = (text: string, max: number) => text.split('\n').map((l) => l.split('|').map((c) => c.trim())).filter((r) => r.some(Boolean)).slice(0, max);
/** "£1.2m", "450k", "2,500" -> pounds. Returns NaN when it isn't a number. */
export function amount(v: string): number {
  const m = v.replace(/[£$€,\s]/g, '').match(/^(-?\d+(?:\.\d+)?)([kmb]n?)?$/i);
  if (!m) return NaN;
  const mult = { k: 1e3, m: 1e6, b: 1e9, bn: 1e9 }[(m[2] ?? '').toLowerCase()] ?? 1;
  return Math.round(Number(m[1]) * mult);
}

/** Reads the founder's lines ("label | value") into facts, skipping anything that doesn't parse. */
export function factsFromForm(f: { summary?: string; problem?: string; solution?: string; whyNow?: string; model?: string; metrics: string; revenue: string; revenueKind: string; funds: string; tam: string; sam: string; som: string; marketNote: string; milestones: string; team: string; useAccounts: boolean }, prev?: DealFacts): DealFacts {
  const metrics = rows(f.metrics, 6).filter((r) => r[0] && r[1]).map((r) => ({ label: clean(r[0]!, 40), value: clean(r[1]!, 20), note: r[2] ? clean(r[2], 60) : undefined }));
  const revenue = rows(f.revenue, 16).map((r) => ({ period: clean(r[0] ?? '', 16), amount: amount(r[1] ?? '') })).filter((r) => r.period && Number.isFinite(r.amount) && r.amount >= 0 && r.amount < 1e11);
  const useOfFunds = rows(f.funds, 8).map((r) => ({ label: clean(r[0] ?? '', 30), pct: Math.round(Number((r[1] ?? '').replace('%', ''))) })).filter((r) => r.label && r.pct > 0 && r.pct <= 100);
  const m = (v: string) => { const n = amount(v); return Number.isFinite(n) && n > 0 ? n : undefined; };
  const market = { tam: m(f.tam), sam: m(f.sam), som: m(f.som), note: clean(f.marketNote, 120) || undefined };
  const milestones = rows(f.milestones, 10).filter((r) => r[0] && r[1]).map((r) => ({ when: clean(r[0]!, 16), text: clean(r[1]!, 90), done: /^(done|yes|y|✓|x)$/i.test(r[2] ?? '') }));
  const team = rows(f.team, 8).filter((r) => r[0]).map((r) => ({ name: clean(r[0]!, 60), role: clean(r[1] ?? '', 50), background: r[2] ? clean(r[2], 120) : undefined }));
  const kind = (REVENUE_KINDS as readonly string[]).includes(f.revenueKind) ? (f.revenueKind as DealFacts['revenueKind']) : 'Revenue';
  const b = { summary: clean(f.summary ?? '', 420), problem: clean(f.problem ?? '', 280) || undefined, solution: clean(f.solution ?? '', 280) || undefined, whyNow: clean(f.whyNow ?? '', 280) || undefined, model: clean(f.model ?? '', 280) || undefined };
  // Still marked as AI-written if the founder kept the reader's summary.
  const brief = b.summary ? { ...b, ai: !!prev?.brief?.ai && prev.brief.summary === b.summary } : undefined;
  return { brief, metrics, revenue, revenueKind: kind, useOfFunds, market: market.tam || market.sam || market.som ? market : undefined, milestones, team, useAccounts: f.useAccounts, source: prev?.source === 'deck' ? 'deck' : 'founder', deckName: prev?.deckName, updatedAt: new Date().toISOString() };
}

/** The same facts written back as the form's lines, so the founder can edit what the deck gave. */
export function factsToForm(x?: DealFacts) {
  const money = (n?: number) => (n == null ? '' : n >= 1e9 ? `£${+(n / 1e9).toFixed(2)}bn` : n >= 1e6 ? `£${+(n / 1e6).toFixed(2)}m` : n >= 1e3 ? `£${+(n / 1e3).toFixed(1)}k` : `£${n}`);
  return {
    summary: x?.brief?.summary ?? '', problem: x?.brief?.problem ?? '', solution: x?.brief?.solution ?? '', whyNow: x?.brief?.whyNow ?? '', model: x?.brief?.model ?? '',
    metrics: (x?.metrics ?? []).map((r) => [r.label, r.value, r.note].filter(Boolean).join(' | ')).join('\n'),
    revenue: (x?.revenue ?? []).map((r) => `${r.period} | ${money(r.amount)}`).join('\n'),
    revenueKind: x?.revenueKind ?? 'Revenue',
    funds: (x?.useOfFunds ?? []).map((r) => `${r.label} | ${r.pct}%`).join('\n'),
    tam: money(x?.market?.tam), sam: money(x?.market?.sam), som: money(x?.market?.som), marketNote: x?.market?.note ?? '',
    milestones: (x?.milestones ?? []).map((r) => `${r.when} | ${r.text}${r.done ? ' | done' : ''}`).join('\n'),
    team: (x?.team ?? []).map((r) => [r.name, r.role, r.background].filter(Boolean).join(' | ')).join('\n'),
    useAccounts: !!x?.useAccounts,
  };
}

/** Monthly revenue from the founder's Financials (synced from Xero or QuickBooks, or typed in): the last 12 months. */
export function accountsSeries(records: Rec[]): { months: { period: string; amount: number; costs: number; customers?: number }[]; synced: boolean } {
  const fin = records.filter((r) => r.module === 'financials' && typeof r.data.month === 'string');
  const byMonth = new Map<string, { amount: number; costs: number; customers?: number; note: string }>();
  for (const r of fin) byMonth.set(String(r.data.month).slice(0, 7), { amount: Number(r.data.revenue) || 0, costs: Number(r.data.costs) || 0, customers: r.data.customers == null || r.data.customers === '' ? undefined : Number(r.data.customers), note: String(r.data.note ?? '') });
  const months = [...byMonth].sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map(([k, v]) => ({ period: k, amount: v.amount, costs: v.costs, customers: v.customers }));
  return { months, synced: [...byMonth.values()].some((v) => /^From (Xero|QuickBooks)/.test(v.note)) };
}

/** Growth from the first to the last point, e.g. 3.2 for 3.2×. */
export const growth = (s: { amount: number }[]) => (s.length >= 2 && s[0]!.amount > 0 ? s.at(-1)!.amount / s[0]!.amount : null);

/** Checks what the deck reader sent back and keeps only well-formed figures. */
export function factsFromModel(j: unknown, deckName: string): DealFacts {
  const o = (j && typeof j === 'object' ? j : {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
  const s = (v: unknown, n: number) => (typeof v === 'string' ? clean(v, n) : typeof v === 'number' ? String(v) : '');
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? amount(v) : NaN);
  const mk = o.market as Record<string, unknown> | undefined;
  const pos = (v: unknown) => { const x = n(v); return Number.isFinite(x) && x > 0 && x < 1e14 ? Math.round(x) : undefined; };
  const kind = s(o.revenueKind, 40);
  const market = mk ? { tam: pos(mk.tam), sam: pos(mk.sam), som: pos(mk.som), note: s(mk.note, 120) || undefined } : undefined;
  const br = (o.brief && typeof o.brief === 'object' ? o.brief : {}) as Record<string, unknown>;
  const summary = s(br.summary, 420);
  return {
    brief: summary ? { summary, problem: s(br.problem, 280) || undefined, solution: s(br.solution, 280) || undefined, whyNow: s(br.whyNow, 280) || undefined, model: s(br.model, 280) || undefined, ai: true } : undefined,
    metrics: arr(o.metrics).map((r) => ({ label: s(r.label, 40), value: s(r.value, 20), note: s(r.note, 60) || undefined })).filter((r) => r.label && r.value).slice(0, 6),
    revenue: arr(o.revenue).map((r) => ({ period: s(r.period, 16), amount: n(r.amount) })).filter((r) => r.period && Number.isFinite(r.amount) && r.amount >= 0 && r.amount < 1e11).map((r) => ({ ...r, amount: Math.round(r.amount) })).slice(0, 16),
    revenueKind: (REVENUE_KINDS as readonly string[]).includes(kind) ? (kind as DealFacts['revenueKind']) : 'Revenue',
    useOfFunds: arr(o.useOfFunds).map((r) => ({ label: s(r.label, 30), pct: Math.round(n(r.pct)) })).filter((r) => r.label && r.pct > 0 && r.pct <= 100).slice(0, 8),
    market: market && (market.tam || market.sam || market.som) ? market : undefined,
    milestones: arr(o.milestones).map((r) => ({ when: s(r.when, 16), text: s(r.text, 90), done: r.done === true })).filter((r) => r.when && r.text).slice(0, 10),
    team: arr(o.team).map((r) => ({ name: s(r.name, 60), role: s(r.role, 50), background: s(r.background, 120) || undefined })).filter((r) => r.name).slice(0, 8),
    source: 'deck', deckName: clean(deckName, 80), updatedAt: new Date().toISOString(),
  };
}

/** Reads a spreadsheet (CSV) of monthly figures: a month or date column, and revenue; costs and customers if there. */
export function monthsFromCsv(rows: string[][]): { months: { month: string; revenue: number; costs?: number; customers?: number }[]; skipped: number; error?: string } {
  if (rows.length < 2) return { months: [], skipped: 0, error: 'The file needs a header row and at least one month.' };
  const h = rows[0]!.map((x) => x.toLowerCase().replace(/[^a-z]/g, ''));
  const col = (...names: string[]) => h.findIndex((x) => names.some((n) => x === n || x.startsWith(n)));
  const m = col('month', 'date', 'period'), r = col('revenue', 'sales', 'income', 'turnover'), c = col('costs', 'cost', 'expenses', 'spend', 'opex'), cu = col('customers', 'clients', 'users');
  if (m < 0 || r < 0) return { months: [], skipped: 0, error: 'Name the columns, e.g. Month, Revenue, Costs, Customers.' };
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const monthOf = (v: string): string => {
    let x = v.trim().match(/^(\d{4})-(\d{1,2})/); if (x) return `${x[1]}-${x[2]!.padStart(2, '0')}`;
    x = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (x) return `${x[3]}-${x[2]!.padStart(2, '0')}`; // UK day/month/year
    x = v.match(/^(\d{1,2})\/(\d{4})$/); if (x) return `${x[2]}-${x[1]!.padStart(2, '0')}`;
    x = v.toLowerCase().match(/^([a-z]{3})[a-z]*[\s-]+(\d{2,4})$/); if (x && MON.includes(x[1]!)) return `${x[2]!.length === 2 ? '20' + x[2] : x[2]}-${String(MON.indexOf(x[1]!) + 1).padStart(2, '0')}`;
    return '';
  };
  const num = (v?: string) => { const n = amount((v ?? '').replace(/^\((.*)\)$/, '-$1')); return Number.isFinite(n) ? n : undefined; };
  const months: { month: string; revenue: number; costs?: number; customers?: number }[] = []; let skipped = 0;
  for (const row of rows.slice(1)) {
    const k = monthOf(row[m] ?? ''), rev = num(row[r]);
    if (!k || rev == null || rev < 0 || +k.slice(5) < 1 || +k.slice(5) > 12) { skipped++; continue; }
    months.push({ month: k, revenue: rev, costs: c >= 0 ? num(row[c]) : undefined, customers: cu >= 0 ? num(row[cu]) : undefined });
  }
  return { months: months.slice(-36), skipped };
}
