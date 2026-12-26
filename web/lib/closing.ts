// What happens to a commitment after it's made. Pure functions, shared by the investor's tracker, the team's and the emails.
import type { Commit } from './db/types';

export const CLOSING_STEPS = ['signed', 'funds', 'issued', 'cert'] as const;
export type ClosingStep = (typeof CLOSING_STEPS)[number];
export const STEP: Record<ClosingStep, { label: string; next: string; done: string; news: (company: string) => string }> = {
  signed: { label: 'Documents signed', next: 'The team will send your documents to sign.', done: 'Documents signed', news: (c) => `Your documents for ${c} are signed. Next, the team will send payment details.` },
  funds: { label: 'Payment received', next: 'The team will send payment details. Check them with us by phone before you pay.', done: 'Payment received', news: (c) => `We’ve received your payment for ${c}. Next, your shares will be issued when the round closes.` },
  issued: { label: 'Shares issued', next: 'Your shares are issued when the round closes.', done: 'Shares issued', news: (c) => `Your shares in ${c} have been issued. Your tax year and three-year hold count from the issue date.` },
  cert: { label: 'Tax certificate ready', next: 'The company applies to HMRC, then we chase your SEIS3 or EIS3. This often takes months.', done: 'Tax certificate ready', news: (c) => `Your SEIS3 or EIS3 certificate for ${c} is ready. You can now claim your tax relief.` },
};
/** Deals without tax relief have no certificate step. */
export const stepsFor = (relief: boolean) => CLOSING_STEPS.filter((s) => relief || s !== 'cert');
export const nextStep = (c: Commit, relief: boolean) => stepsFor(relief).find((s) => !c[s]);

/** The date HMRC counts from: when the shares were issued. Until that's known, the day of the commitment stands in. */
export const heldFrom = (c: Pick<Commit, 'issuedOn' | 'createdAt'>) => c.issuedOn ?? c.createdAt.slice(0, 10);
