// Gains finder: which clients can still use a capital gain with EIS deferral or SEIS reinvestment relief.
// Pure functions; the page runs them in the browser so client data never leaves the adviser's machine.
import { parseCsv } from './outreach';
import { taxYearOf } from './taxpack';

export type Gain = { client: string; date: string; amount: number; asset: string };
const addYears = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + n); return d.toISOString().slice(0, 10); };
const days = (from: string, to: string) => Math.round((new Date(to + 'T00:00:00Z').getTime() - new Date(from + 'T00:00:00Z').getTime()) / 86_400_000);

/**
 * EIS deferral relief: the EIS shares must be issued between 1 year before and 3 years after the gain.
 * SEIS reinvestment relief: SEIS shares issued in the tax year of the gain, or the next year with the shares
 * carried back, exempt up to half of the gain reinvested. So the last day is 5 April two tax years on.
 */
export function analyse(g: Gain, todayIso: string) {
  const eisBy = addYears(g.date, 3), eisLeft = days(todayIso, eisBy);
  const start = Number(taxYearOf(g.date).slice(0, 4)), seisBy = `${start + 2}-04-05`, seisLeft = days(todayIso, seisBy);
  return { ...g, eisBy, eisLeft, eisOpen: eisLeft >= 0, seisBy, seisLeft, seisOpen: seisLeft >= 0 && g.date <= todayIso, soonest: Math.min(...[eisLeft, seisLeft].filter((n) => n >= 0), Infinity) };
}
export type Result = ReturnType<typeof analyse>;

const toIso = (s: string) => {
  const t = s.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return `${m[1]}-${m[2]!.padStart(2, '0')}-${m[3]!.padStart(2, '0')}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(t); // UK order: day/month/year
  if (m) { const y = m[3]!.length === 2 ? `20${m[3]}` : m[3]!; return `${y}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`; }
  return '';
};
/** Reads a spreadsheet export: needs a client column, a date column and a gain column (any order, any extra columns). */
export function readGains(csv: string): { rows: Gain[]; skipped: number; error?: string } {
  const all = parseCsv(csv).filter((r) => r.some((c) => c.trim()));
  if (all.length < 2) return { rows: [], skipped: 0, error: 'Add a header row and at least one client.' };
  const h = all[0]!.map((c) => c.toLowerCase());
  const used = new Set<number>();
  const col = (re: RegExp) => { const i = h.findIndex((c, k) => !used.has(k) && re.test(c)); if (i >= 0) used.add(i); return i; };
  // Dates first, so a column like "Date of gain" isn't mistaken for the amount.
  const di = col(/date|disposal|sold|when/), ci = col(/client|name|ref/), ai = col(/gain|amount|profit|value/), ki = col(/asset|what|type|description/);
  if (ci < 0 || di < 0 || ai < 0) return { rows: [], skipped: 0, error: 'Name your columns: client, date of the gain, and gain amount.' };
  let skipped = 0;
  const rows = all.slice(1).flatMap((r) => {
    const date = toIso(r[di] ?? ''), amount = Number(String(r[ai] ?? '').replace(/[£,\s]/g, ''));
    if (!date || !(amount > 0)) { skipped++; return []; }
    return [{ client: (r[ci] ?? '').trim().slice(0, 80) || 'Unnamed', date, amount, asset: ki >= 0 ? (r[ki] ?? '').trim().slice(0, 80) : '' }];
  });
  return { rows, skipped };
}
