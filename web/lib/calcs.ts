// Dealflo's calculators: pure functions, shared by the pages and the tests. Illustrations only.
// Dealflo's own fee never appears in an investor, dealmaker or partner calculator; package prices only in the founder's.

const clamp = (n: number, lo = 0, hi = 1e12) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);
const r0 = Math.round;

/* ---------- founders: what a raise brings in for the package fee ---------- */
export interface RaiseIn { target: number; fee: number; achievedPct: number; ticket: number; margin: number; investorBudget: number }
export function raise(i: RaiseIn) {
  const target = clamp(i.target), fee = clamp(i.fee), achieved = clamp(i.achievedPct, 0, 100) / 100, ticket = clamp(i.ticket, 1);
  const received = target * achieved;
  return {
    target, fee, received, afterFee: Math.max(0, received - fee),
    feePct: target ? (fee / target) * 100 : 0, perPound: fee ? target / fee : 0,
    investors: Math.max(1, Math.ceil(target / ticket)),
    /** sales the business would need to make the same money as profit, at this margin (raising isn't income, and it dilutes) */
    salesForSame: i.margin > 0 ? target / (clamp(i.margin, 0.1, 100) / 100) : 0,
    /** an investor spreading their budget across four companies, as many do */
    perCompany: clamp(i.investorBudget) / 4,
  };
}

/* ---------- dealmakers: what introductions could earn ---------- */
export interface EarnIn { sourced: number; completionPct: number; avgRaise: number; ratePct: number; packages: number; perPackage: number; carry: boolean; exitPct: number; exitMultiple: number; carryPct: number; carrySharePct: number; years: number }
export function earnings(i: EarnIn) {
  const deals = r0(clamp(i.sourced) * clamp(i.completionPct, 0, 100) / 100);
  const capital = deals * clamp(i.avgRaise);
  const perDeal = clamp(i.avgRaise) * clamp(i.ratePct, 0, 100) / 100;
  const dealEarn = deals * perDeal, packageEarn = clamp(i.packages) * clamp(i.perPackage);
  const annual = dealEarn + packageEarn;
  // Carry: on the year's completed deals that exit, on gains above what investors put in.
  const exits = i.carry ? deals * clamp(i.exitPct, 0, 100) / 100 : 0;
  const gainsPerExit = Math.max(0, clamp(i.exitMultiple) - 1) * clamp(i.avgRaise);
  const pool = exits * gainsPerExit * clamp(i.carryPct, 0, 100) / 100;
  const myCarry = pool * clamp(i.carrySharePct, 0, 100) / 100;
  return { deals, capital, perDeal, dealEarn, packageEarn, annual, monthly: annual / 12, exits, pool, myCarry, years: clamp(i.years, 1, 30) };
}

/* ---------- investors: one investment, with relief, an exit and a total loss ---------- */
export type Scheme = 'SEIS' | 'EIS' | 'None';
export interface ReturnsIn { scheme: Scheme; amount: number; taxAvailable: number; allowanceUsed: number; multiple: number; years: number; carryPct: number; lossRate: number; savingsPct: number }
export const SCHEME_RATE: Record<Scheme, number> = { SEIS: 0.5, EIS: 0.3, None: 0 };
export const SCHEME_CAP: Record<Scheme, number> = { SEIS: 200_000, EIS: 1_000_000, None: 0 };
export function returns(i: ReturnsIn) {
  const amount = clamp(i.amount), rate = SCHEME_RATE[i.scheme];
  const qualifying = Math.min(amount, Math.max(0, SCHEME_CAP[i.scheme] - clamp(i.allowanceUsed)));
  const relief = Math.min(qualifying * rate, clamp(i.taxAvailable));
  const cost = amount - relief;
  const proceeds = amount * clamp(i.multiple, 0, 1000);
  const carry = Math.max(0, proceeds - amount) * clamp(i.carryPct, 0, 100) / 100;
  const exitCash = proceeds - carry;
  const gain = exitCash - amount, gainWithRelief = exitCash - cost;
  const lossRelief = cost * clamp(i.lossRate, 0, 1);
  const worst = cost - lossRelief;
  const years = clamp(i.years, 1, 30), s = clamp(i.savingsPct, 0, 20) / 100;
  const savings = amount * Math.pow(1 + s, years) - amount;
  const annualised = cost > 0 && exitCash > 0 ? Math.pow(exitCash / cost, 1 / years) - 1 : -1;
  return { amount, relief, reliefCapped: qualifying * rate > relief, overAllowance: amount - qualifying, cost, proceeds, carry, exitCash, gain, gainWithRelief, lossRelief, worst, savings, annualised, cgtFree: i.scheme !== 'None' };
}

/* ---------- investors: spreading money across companies ---------- */
export const OUTCOMES = ['Complete losses', 'Partial recovery', 'Capital back', 'Successful exits', 'Exceptional exits'] as const;
export interface PortfolioIn { budget: number; years: number; rows: { count: number; multiple: number }[]; carry: boolean; carryPct: number }
export const PRESETS: Record<string, PortfolioIn['rows']> = {
  'Loss-heavy': [{ count: 6, multiple: 0 }, { count: 2, multiple: 0.5 }, { count: 1, multiple: 1 }, { count: 1, multiple: 4 }, { count: 0, multiple: 20 }],
  Mixed: [{ count: 4, multiple: 0 }, { count: 2, multiple: 0.4 }, { count: 2, multiple: 1 }, { count: 1, multiple: 3 }, { count: 1, multiple: 15 }],
  'All fail': [{ count: 10, multiple: 0 }, { count: 0, multiple: 0.5 }, { count: 0, multiple: 1 }, { count: 0, multiple: 3 }, { count: 0, multiple: 15 }],
};
export function portfolio(i: PortfolioIn) {
  const rows = OUTCOMES.map((label, k) => ({ label, count: r0(clamp(i.rows[k]?.count ?? 0, 0, 500)), multiple: clamp(i.rows[k]?.multiple ?? 0, 0, 1000) }));
  const n = rows.reduce((a, r) => a + r.count, 0), budget = clamp(i.budget), each = n ? budget / n : 0;
  const cr = i.carry ? clamp(i.carryPct, 0, 100) / 100 : 0;
  // Carry is deal by deal: only on proceeds above that company's own allocation. Losses elsewhere don't offset it.
  const out = rows.map((r) => { const gross = r.count * each * r.multiple, carry = r.count * Math.max(0, each * r.multiple - each) * cr; return { ...r, invested: r.count * each, gross, carry, net: gross - carry }; });
  const gross = out.reduce((a, r) => a + r.gross, 0), carry = out.reduce((a, r) => a + r.carry, 0), net = gross - carry;
  const years = clamp(i.years, 1, 30), multiple = budget ? net / budget : 0;
  const biggest = out.filter((r) => r.count).reduce((m, r) => Math.max(m, r.count ? (each * r.multiple * (1 - (r.multiple > 1 ? cr * (1 - 1 / r.multiple) : 0))) : 0), 0);
  return { rows: out, n, each, gross, carry, net, gain: net - budget, multiple, annualised: multiple > 0 ? Math.pow(multiple, 1 / years) - 1 : -1, biggestShare: net ? biggest / net : 0, lostToFailures: (out[0]?.invested ?? 0), budget };
}

/* ---------- team only: what the SeedLegals partnership brings in ---------- */
export interface PartnerIn { founders: number; readyPct: number; listingPct: number; readyPrice: number; listingPrice: number; slPackagePct: number; capital: number; feePct: number; spvPct: number; slFeePct: number; multiple: number; carryPct: number; slCarryPct: number }
export function partnership(i: PartnerIn) {
  const n = clamp(i.founders), ready = r0(n * clamp(i.readyPct, 0, 100) / 100), listing = r0(Math.min(n - ready, n * clamp(i.listingPct, 0, 100) / 100));
  const packages = ready * clamp(i.readyPrice) + listing * clamp(i.listingPrice);
  const slPackages = packages * clamp(i.slPackagePct, 0, 100) / 100;
  const capital = clamp(i.capital), fee = capital * clamp(i.feePct, 0, 100) / 100, spv = capital * clamp(i.spvPct, 0, 100) / 100, netFee = Math.max(0, fee - spv);
  const slFee = netFee * clamp(i.slFeePct, 0, 100) / 100;
  const atExit = (m: number) => { const gains = Math.max(0, capital * m - capital), carry = gains * clamp(i.carryPct, 0, 100) / 100, sl = carry * clamp(i.slCarryPct, 0, 100) / 100; return { gains, carry, sl, dealflo: carry - sl }; };
  const exit = atExit(clamp(i.multiple, 0, 1000));
  return {
    ready, listing, waitlist: n - ready - listing, packages, slPackages, fee, spv, netFee, slFee, capitalToFounders: capital,
    slUpfront: slPackages + slFee, slCarry: exit.sl, slTotal: slPackages + slFee + exit.sl,
    dealfloUpfront: packages - slPackages + netFee - slFee, dealfloCarry: exit.dealflo, exit,
    sensitivity: [1, 2, 3, 5, 10].map((m) => ({ m, ...atExit(m) })),
  };
}
