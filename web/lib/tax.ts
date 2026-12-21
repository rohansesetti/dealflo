// SEIS / EIS tax estimate, as a pure function so it can be tested and shown anywhere.
// Rules used (2026/27): SEIS 50% income tax relief on up to £200k a year; EIS 30% on up to £1m
// (£2m if the extra is in knowledge-intensive companies, not modelled). Relief can be claimed in the
// year the shares are issued or carried back to the year before, within that year's limit, and never
// more than the income tax paid that year. SEIS reinvestment relief exempts the lower of 50% of a gain
// and 50% of the SEIS amount relieved in the same year. EIS deferral delays a gain up to the amount invested.
// Estimate only: it does not check eligibility, holding periods or the many conditions on each relief.

import { taxYear } from './format';

export type Scheme = 'SEIS' | 'EIS';
export type ClaimYear = 'best' | 'this' | 'last';

export const SCHEME = {
  SEIS: { rate: 0.5, cap: 200_000 },
  EIS: { rate: 0.3, cap: 1_000_000 },
} as const;

export interface TaxInput {
  scheme: Scheme;
  amount: number;
  /** income tax for the current tax year (estimate) */
  taxThis: number;
  /** income tax for last tax year: the bill paid by 31 January */
  taxLast: number;
  claim: ClaimYear;
  /** a capital gain to shelter, and the year it was made */
  gain: number;
  gainYear: 'this' | 'last';
  cgtRate: number;
  /** income tax rate used for loss relief if the company fails */
  marginal: number;
}

export interface TaxResult {
  thisYear: string; lastYear: string;
  /** amount of the investment treated as made in each year */
  amtThis: number; amtLast: number;
  reliefThis: number; reliefLast: number; relief: number;
  /** relief lost because the investment is over the limit or above the tax paid */
  unused: number;
  /** SEIS: tax that never has to be paid. EIS: tax put off until the shares are sold. */
  cgtSaved: number; cgtDeferred: number;
  netCost: number;
  lossRelief: number; worst: number;
  deadline: string; daysLeft: number;
}

const clamp = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** The tax year end (5 April) for the year containing `iso`, and the days left until it. */
export function yearEnd(isoDay: string): { day: string; daysLeft: number } {
  const d = new Date(isoDay + 'T12:00:00Z');
  const y = d.getUTCFullYear();
  const end = d.getTime() <= Date.UTC(y, 3, 5, 12) ? y : y + 1;
  const day = `${end}-04-05`;
  return { day, daysLeft: Math.round((new Date(day + 'T12:00:00Z').getTime() - d.getTime()) / 86_400_000) };
}

export function estimate(i: TaxInput, todayIso: string): TaxResult {
  const { rate, cap } = SCHEME[i.scheme];
  const amount = clamp(i.amount), taxThis = clamp(i.taxThis), taxLast = clamp(i.taxLast);
  const thisYear = taxYear(todayIso + 'T12:00:00Z');
  const lastYear = `${+thisYear.slice(0, 4) - 1}/${thisYear.slice(2, 4)}`;

  // How much of the investment counts in each year. "best" uses last year first (the bill being paid now),
  // only up to the amount that last year's tax can absorb, then puts the rest in this year.
  let amtLast = 0, amtThis = 0;
  if (i.claim === 'last') amtLast = Math.min(amount, cap);
  else if (i.claim === 'this') amtThis = Math.min(amount, cap);
  else {
    amtLast = Math.min(amount, cap, taxLast / rate);
    amtThis = Math.min(amount - amtLast, cap);
  }
  const reliefLast = Math.min(amtLast * rate, taxLast);
  const reliefThis = Math.min(amtThis * rate, taxThis);
  const relief = reliefLast + reliefThis;
  const unused = amount * rate - relief;

  const gain = clamp(i.gain), cgtRate = clamp(i.cgtRate);
  let cgtSaved = 0, cgtDeferred = 0;
  if (gain) {
    if (i.scheme === 'SEIS') {
      // Reinvestment relief needs SEIS income tax relief in the same year as the gain.
      const sameYear = i.gainYear === 'this' ? amtThis : amtLast;
      cgtSaved = Math.min(gain * 0.5, sameYear * 0.5) * cgtRate;
    } else {
      cgtDeferred = Math.min(gain, amount) * cgtRate;
    }
  }
  const netCost = amount - relief - cgtSaved;
  const lossRelief = (amount - relief) * clamp(i.marginal);
  const worst = Math.max(0, amount - relief - lossRelief - cgtSaved);
  const end = yearEnd(todayIso);
  return { thisYear, lastYear, amtThis, amtLast, reliefThis, reliefLast, relief, unused: Math.max(0, unused), cgtSaved, cgtDeferred, netCost, lossRelief, worst, deadline: end.day, daysLeft: end.daysLeft };
}
