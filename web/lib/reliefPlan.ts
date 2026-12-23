// SEIS/EIS relief planner for accountants and advisers. Pure functions, used on the page and in tests.
// Investor rules for shares issued in 2025/26 and 2026/27: SEIS 50% income tax relief on up to £200,000 a year;
// EIS 30% on up to £1m a year, or £2m if everything above £1m goes into knowledge-intensive companies.
// Relief reduces the tax bill to nil but no further, and can be carried back one tax year.

export type Scheme = 'SEIS' | 'EIS';
export type YearChoice = 'auto' | 'this' | 'last';
export interface PlanRow { id: string; company: string; scheme: Scheme; amount: number; year: YearChoice; kic?: boolean }
export interface PlanInput { client: string; taxThis: number; taxLast: number; rows: PlanRow[]; gain: number; gainYear: 'this' | 'last'; cgtRate: number; marginal: number }
export interface RowResult extends PlanRow { amtThis: number; amtLast: number; overCap: number; reliefThis: number; reliefLast: number; relief: number; net: number; lossRelief: number; worst: number }
export interface YearResult { label: string; liability: number; invested: number; claimable: number; relief: number; unused: number }
export interface PlanResult {
  thisYear: string; lastYear: string;
  rows: RowResult[]; years: { this: YearResult; last: YearResult };
  amount: number; relief: number; cgtSaved: number; cgtDeferred: number; net: number; lossRelief: number; worst: number;
  seisGainMatched: number; eisGainDeferred: number;
  deadline: string; daysLeft: number; claimBy: { this: string; last: string };
  notes: { tone: 'warn' | 'info'; text: string }[];
}

export const RATE: Record<Scheme, number> = { SEIS: 0.5, EIS: 0.3 };
export const SEIS_CAP = 200_000, EIS_CAP = 1_000_000, EIS_KIC_EXTRA = 1_000_000;
export const MARGINAL_RATES = [0.2, 0.21, 0.4, 0.42, 0.45, 0.48] as const;
export const CGT_RATES = [0.18, 0.24] as const;
const pos = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0);
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Tax year labels for a date: "2026/27" runs 6 April 2026 to 5 April 2027. */
export function taxYears(todayIso: string) {
  const y = +todayIso.slice(0, 4), start = todayIso.slice(5, 10) >= '04-06' ? y : y - 1;
  const lab = (s: number) => `${s}/${String((s + 1) % 100).padStart(2, '0')}`;
  const end = `${start + 1}-04-05`;
  return { thisYear: lab(start), lastYear: lab(start - 1), end, start, daysLeft: Math.round((Date.parse(end + 'T12:00:00Z') - Date.parse(todayIso.slice(0, 10) + 'T12:00:00Z')) / 86_400_000) };
}

/** Anything typed or loaded, made safe: numbers positive and bounded, choices from the allowed lists. */
export function cleanInput(x: unknown): PlanInput {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const rows = (Array.isArray(o.rows) ? o.rows : []).slice(0, 30).map((r, i) => {
    const q = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    return { id: typeof q.id === 'string' ? q.id.slice(0, 20) : `r${i}`, company: typeof q.company === 'string' ? q.company.slice(0, 80) : '', scheme: q.scheme === 'SEIS' ? 'SEIS' : 'EIS', amount: Math.round(pos(q.amount)), year: q.year === 'this' || q.year === 'last' ? q.year : 'auto', kic: q.kic === true } as PlanRow;
  });
  const pick = <T extends number>(v: unknown, list: readonly T[], d: T) => (list.includes(v as T) ? (v as T) : d);
  return { client: typeof o.client === 'string' ? o.client.slice(0, 80) : '', taxThis: Math.round(pos(o.taxThis)), taxLast: Math.round(pos(o.taxLast)), rows, gain: Math.round(pos(o.gain)), gainYear: o.gainYear === 'last' ? 'last' : 'this', cgtRate: pick(o.cgtRate, CGT_RATES, 0.24), marginal: pick(o.marginal, MARGINAL_RATES, 0.45) };
}

export function plan(input: PlanInput, todayIso: string): PlanResult {
  const ty = taxYears(todayIso);
  const rows = input.rows.filter((r) => r.amount > 0);
  // Room left under each scheme's annual limit, per year.
  const capFor = (scheme: Scheme, year: 'this' | 'last') => scheme === 'SEIS' ? SEIS_CAP : EIS_CAP + Math.min(EIS_KIC_EXTRA, rows.filter((r) => r.scheme === 'EIS' && r.kic && (r.year === year || r.year === 'auto')).reduce((a, r) => a + r.amount, 0));
  const room = { this: { SEIS: capFor('SEIS', 'this'), EIS: capFor('EIS', 'this') }, last: { SEIS: capFor('SEIS', 'last'), EIS: capFor('EIS', 'last') } };
  const res: RowResult[] = rows.map((r) => ({ ...r, amtThis: 0, amtLast: 0, overCap: 0, reliefThis: 0, reliefLast: 0, relief: 0, net: 0, lossRelief: 0, worst: 0 }));
  const place = (x: RowResult, year: 'this' | 'last', amt: number) => {
    const fit = Math.min(amt, room[year][x.scheme]);
    room[year][x.scheme] -= fit;
    if (year === 'this') x.amtThis += fit; else x.amtLast += fit;
    return amt - fit;
  };
  // Fixed choices first, then "best year" rows: SEIS before EIS, each using last year's spare tax first.
  for (const x of res) if (x.year !== 'auto') x.overCap += place(x, x.year, x.amount);
  const used = { this: () => res.reduce((a, x) => a + x.amtThis * RATE[x.scheme], 0), last: () => res.reduce((a, x) => a + x.amtLast * RATE[x.scheme], 0) };
  for (const x of [...res.filter((r) => r.year === 'auto')].sort((a, b) => RATE[b.scheme] - RATE[a.scheme])) {
    const spare = Math.max(0, input.taxLast - used.last());
    const toLast = Math.min(x.amount, Math.floor(spare / RATE[x.scheme]));
    const leftAfterLast = toLast > 0 ? place(x, 'last', toLast) : 0;
    const rest = x.amount - toLast + leftAfterLast;
    x.overCap += rest > 0 ? place(x, 'this', rest) : 0;
  }
  // Relief can't exceed the year's tax: if it would, every row in that year is scaled down equally.
  const year = (key: 'this' | 'last', label: string, liability: number): YearResult => {
    const amt = (x: RowResult) => (key === 'this' ? x.amtThis : x.amtLast);
    const claimable = res.reduce((a, x) => a + amt(x) * RATE[x.scheme], 0);
    const relief = Math.min(claimable, liability), f = claimable ? relief / claimable : 0;
    for (const x of res) { const v = r2(amt(x) * RATE[x.scheme] * f); if (key === 'this') x.reliefThis = v; else x.reliefLast = v; }
    return { label, liability, invested: res.reduce((a, x) => a + amt(x), 0), claimable: r2(claimable), relief: r2(relief), unused: r2(claimable - relief) };
  };
  const years = { last: year('last', ty.lastYear, input.taxLast), this: year('this', ty.thisYear, input.taxThis) };
  for (const x of res) { x.relief = r2(x.reliefThis + x.reliefLast); x.net = r2(x.amount - x.relief); x.lossRelief = r2(x.net * input.marginal); x.worst = r2(x.net - x.lossRelief); }

  // Gains. SEIS reinvestment: half of a gain is exempt where it's matched by SEIS shares with income tax relief in the gain's year.
  // EIS deferral: the rest of the gain can be put off by investing in EIS (gain from 3 years before to 1 year after).
  const seisInGainYear = res.filter((x) => x.scheme === 'SEIS').reduce((a, x) => a + (input.gainYear === 'this' ? x.amtThis : x.amtLast), 0);
  const seisGainMatched = Math.min(input.gain, seisInGainYear);
  const eisTotal = res.filter((x) => x.scheme === 'EIS').reduce((a, x) => a + x.amount, 0);
  const eisGainDeferred = Math.min(input.gain - seisGainMatched, eisTotal);
  const cgtSaved = r2(seisGainMatched * 0.5 * input.cgtRate), cgtDeferred = r2(eisGainDeferred * input.cgtRate);

  const amount = res.reduce((a, x) => a + x.amount, 0), relief = r2(years.this.relief + years.last.relief);
  const lossRelief = r2(res.reduce((a, x) => a + x.lossRelief, 0));
  const net = r2(amount - relief - cgtSaved), worst = r2(Math.max(0, net - lossRelief));
  const notes: PlanResult['notes'] = [];
  const unused = years.this.unused + years.last.unused;
  if (unused > 0) notes.push({ tone: 'warn', text: `£${Math.round(unused).toLocaleString('en-GB')} of relief can’t be used because the tax bill isn’t big enough. Move some investment to the other year, or invest less under that scheme.` });
  const over = res.reduce((a, x) => a + x.overCap, 0);
  if (over > 0) notes.push({ tone: 'warn', text: `£${over.toLocaleString('en-GB')} is over the annual limit (SEIS £200,000; EIS £1m, or £2m with knowledge-intensive companies) and gets no income tax relief.` });
  if (input.gain && input.gainYear === 'last' && !res.some((x) => x.scheme === 'SEIS' && x.amtLast)) notes.push({ tone: 'info', text: `SEIS reinvestment relief for a ${ty.lastYear} gain needs SEIS shares carried back to ${ty.lastYear}. Set an SEIS investment to “${ty.lastYear}”.` });
  if (input.gain > seisGainMatched + eisGainDeferred) notes.push({ tone: 'info', text: `£${(input.gain - seisGainMatched - eisGainDeferred).toLocaleString('en-GB')} of the gain isn’t covered by these investments.` });
  if (res.some((x) => x.kic)) notes.push({ tone: 'info', text: 'The higher EIS limit only applies to the part above £1m that goes into knowledge-intensive companies. Check the companies’ status with them.' });
  if (ty.daysLeft <= 120) notes.push({ tone: 'info', text: `${ty.daysLeft} days until 5 April: shares must be issued by then to count in ${ty.thisYear}.` });
  const claimDeadline = (s: number) => `31 January ${s + 7}`; // 5 years after 31 January following the tax year
  return { thisYear: ty.thisYear, lastYear: ty.lastYear, rows: res, years, amount, relief, cgtSaved, cgtDeferred, net, lossRelief, worst, seisGainMatched, eisGainDeferred, deadline: ty.end, daysLeft: ty.daysLeft, claimBy: { this: claimDeadline(ty.start), last: claimDeadline(ty.start - 1) }, notes };
}

const gbp = (n: number) => '£' + Math.round(n).toLocaleString('en-GB');
/** The plan in plain English for the client: what they put in, what comes back, the worst case and what to do next. */
export function clientSummary(input: PlanInput, r: PlanResult, firm: string, todayIso: string): { title: string; lines: string[]; steps: string[]; caveats: string[] } {
  const who = input.client || 'you';
  const lines = [
    `If ${who === 'you' ? 'you invest' : `${who} invests`} ${gbp(r.amount)} in the companies below, the income tax relief is about ${gbp(r.relief)}${r.years.last.relief && r.years.this.relief ? ` (${gbp(r.years.last.relief)} against ${r.lastYear} by carrying back, and ${gbp(r.years.this.relief)} against ${r.thisYear})` : r.years.last.relief ? `, all against ${r.lastYear} by carrying it back` : ` against ${r.thisYear}`}.`,
    ...(r.cgtSaved ? [`SEIS reinvestment relief takes ${gbp(r.seisGainMatched / 2)} of the capital gain out of tax for good, saving about ${gbp(r.cgtSaved)} of capital gains tax.`] : []),
    ...(r.cgtDeferred ? [`Investing in EIS puts off about ${gbp(r.cgtDeferred)} of capital gains tax on ${gbp(r.eisGainDeferred)} of the gain. It becomes due when the EIS shares are sold, unless reinvested again.`] : []),
    `After relief, the investment costs about ${gbp(r.net)}.`,
    `These are high-risk investments. If every company failed, loss relief at ${Math.round(input.marginal * 100)}% could give back up to ${gbp(r.lossRelief)} more, so the most that could be lost is about ${gbp(r.worst)}.`,
    'If the shares are held for at least three years and the relief isn’t withdrawn, any gain when they are sold is free of capital gains tax.',
  ];
  const steps = [
    `Shares must be issued by 5 April ${r.deadline.slice(0, 4)} to count in ${r.thisYear}${r.years.last.relief ? `; carry back to ${r.lastYear} is claimed for shares issued in ${r.thisYear}` : ''}.`,
    'Each company sends an SEIS3 or EIS3 certificate once it has been trading or spending the money for a while. Relief is claimed with it.',
    `Claim on the self assessment return, or with the claim form on the certificate. ${r.thisYear} claims can be made until ${r.claimBy.this}.`,
    'Keep the shares for at least three years, or the relief can be taken back.',
  ];
  const caveats = [
    'This is an illustration based on the figures entered, not advice. Relief depends on individual circumstances, on each company keeping its SEIS or EIS status, and on the rules, which can change.',
    'Income tax relief can’t be more than the income tax due for the year. The investments are high risk: the companies can fail, and the shares are hard to sell.',
  ];
  return { title: `SEIS and EIS plan${input.client ? ` for ${input.client}` : ''}, prepared by ${firm} on ${new Date(todayIso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`, lines, steps, caveats };
}
