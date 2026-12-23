/*
 * R&D tax relief estimate for accounting periods starting on or after 1 April 2024 (HMRC):
 *  - Merged scheme: a taxable 20% expenditure credit. Net benefit about 15% for profit-makers paying 25%
 *    corporation tax, about 16.2% for loss-makers (notional tax at 19%).
 *  - ERIS: loss-making SMEs whose qualifying R&D is at least 30% of total spend deduct an extra 86% and can
 *    surrender the loss for a 14.5% payable credit: about 27% of qualifying spend.
 * Claims can be capped (PAYE cap: £20,000 plus 300% of PAYE and NIC), so this is a guide, not advice.
 */
export function rndEstimate(spend: number, total: number, lossMaking: boolean) {
  const intensity = total > 0 ? spend / total : 0;
  if (lossMaking && intensity >= 0.3) return { scheme: 'ERIS' as const, rate: 1.86 * 0.145, intensity };
  return { scheme: 'Merged scheme' as const, rate: lossMaking ? 0.162 : 0.15, intensity };
}
/** First-time claimants (no claim in the previous 3 years) must notify HMRC within 6 months of the period end. */
export const notifyBy = (periodEnd: string) => { const d = new Date(periodEnd + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 6); return d.toISOString().slice(0, 10); };
/** The claim itself must be made within 2 years of the end of the accounting period. */
export const claimBy = (periodEnd: string) => { const d = new Date(periodEnd + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + 2); return d.toISOString().slice(0, 10); };
