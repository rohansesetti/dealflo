import type { PublicUser } from './db/types';

/*
 * Investor onboarding, built to the FCA's rules for promoting high-risk investments (COBS 4.12A, PS22/10):
 *  1. investor status (certified high net worth, sophisticated, or restricted investor statement)
 *  2. identity check
 *  3. appropriateness test: different questions each time, no yes/no answers, and from the second
 *     attempt onwards at least 24 hours before the next one
 *  4. personalised risk warning, then a cooling-off period of at least 24 hours from when the investor
 *     asks to see investments, after which they confirm they still want to go ahead.
 * Only then are deal terms shown or commitments taken. The team (IRM) is never gated.
 * Have a lawyer check the wording and flow before launch.
 */

export const COOLING_MS = 24 * 60 * 60 * 1000;
export const RETEST_MS = 24 * 60 * 60 * 1000;
export const QUIZ_SIZE = 6;
export const QUIZ_PASS = 5;

/** The FCA's standard risk warning for non-readily realisable securities (COBS 4.12A.11R). */
export const RISK_WARNING = 'Don’t invest unless you’re prepared to lose all the money you invest. This is a high-risk investment and you are unlikely to be protected if something goes wrong.';
export const personalWarning = (name: string) => `${name.split(' ')[0] || 'Before you go on'}, this is a high-risk investment. How would you feel if you lost the money you’re about to invest?`;

export type Q = { id: string; q: string; a: string[]; right: number; why: string };
/** Question bank. Each attempt draws a different set, with answers in a different order. */
export const BANK: Q[] = [
  { id: 'lose', q: 'If a company you invest in through Dealflo fails, what is the most likely result?', a: ['You lose all the money you put in', 'The FSCS pays you back up to £85,000', 'Dealflo returns your money', 'You get your money back after five years'], right: 0, why: 'Most start-ups fail, and when they do investors usually lose everything they put in.' },
  { id: 'fscs', q: 'Which protection do you have if an investment made through Dealflo performs badly?', a: ['None: poor performance is not covered by the FSCS or the Financial Ombudsman', 'The FSCS covers losses up to £85,000', 'Your bank refunds it', 'Dealflo’s insurance covers it'], right: 0, why: 'Protection schemes do not cover an investment simply losing value.' },
  { id: 'sell', q: 'You want your money back two years after investing. What is most likely?', a: ['You probably can’t sell the shares, because there is rarely a buyer', 'You can sell them on the stock market the next day', 'The company must buy them back', 'Dealflo will buy them at the price you paid'], right: 0, why: 'Shares in private companies are illiquid. It usually takes years, and a sale or listing of the company, to get money back.' },
  { id: 'time', q: 'Even if the company does well, when are you most likely to see a return?', a: ['After several years, if the company is sold or lists', 'Within a few months', 'Every quarter, as a dividend', 'At the end of the first year'], right: 0, why: 'Returns usually come only when the company is sold or lists, which can take many years.' },
  { id: 'dil', q: 'The company raises more money later by issuing new shares. What happens to your shares?', a: ['Your percentage of the company goes down unless you invest again', 'Your percentage goes up', 'Nothing changes', 'Your shares are cancelled'], right: 0, why: 'New shares dilute existing holders. Later rounds can also be at a lower price.' },
  { id: 'div', q: 'How often do early-stage companies pay dividends?', a: ['Rarely: they usually reinvest any profit', 'Every year, by law', 'Monthly, once they are trading', 'Whenever the share price rises'], right: 0, why: 'Start-ups rarely pay dividends, so you should not expect income from the investment.' },
  { id: 'spread', q: 'Which approach makes losing everything less likely?', a: ['Spreading money across several companies and keeping it to a small part of your savings', 'Putting everything into the company you like most', 'Borrowing to invest more', 'Only investing in companies with tax relief'], right: 0, why: 'A rule of thumb is not to put more than 10% of your money into high-risk investments, and to spread it.' },
  { id: 'tax', q: 'What is true about SEIS and EIS tax relief?', a: ['It depends on your tax position and the company keeping its status, and can be withdrawn', 'It is guaranteed once you invest', 'It means you can’t lose money', 'It pays you back in cash within a month'], right: 0, why: 'Relief can be lost if the company or you break the rules, and it reduces a loss rather than removing it.' },
  { id: 'spv', q: 'On Dealflo, investors in a round usually hold their shares through a nominee or SPV. What does that change?', a: ['How the shares are held, not the risk of the investment', 'It guarantees a return', 'It means you own shares in Dealflo', 'It lets you sell at any time'], right: 0, why: 'A pooled vehicle makes the cap table simpler, but your money is still exposed to the company’s success or failure.' },
  { id: 'advice', q: 'Dealflo shows you a memo written by an analyst. What is it?', a: ['Information to help you decide, not personal advice on whether to invest', 'A recommendation that the investment suits you', 'A guarantee the figures are correct', 'An offer to buy your shares later'], right: 0, why: 'You decide whether to invest. If you need advice, speak to a regulated adviser.' },
  { id: 'min', q: 'A round has a minimum close and doesn’t reach it. What usually happens?', a: ['The round doesn’t complete and committed money is not taken', 'The company takes whatever was committed', 'Dealflo tops up the difference', 'Investors are charged a penalty'], right: 0, why: 'Below the minimum close, no investor money moves to the company.' },
  { id: 'scam', q: 'Someone you don’t know offers you a share in a “can’t lose” private deal by phone. What should you do?', a: ['Treat it as a likely scam and check the firm on the FCA register', 'Invest quickly before it closes', 'Pay a small deposit to hold your place', 'Give your bank details to receive a bonus'], right: 0, why: 'Pressure to act fast and promised returns are classic signs of investment fraud.' },
];

const rand = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** A fresh set of questions with shuffled answers. Returns the questions and, for each, the order the answers are shown in. */
export function drawQuiz(seed = Date.now()) {
  const r = rand(seed % 4294967296);
  const pool = [...BANK].sort(() => r() - 0.5).slice(0, QUIZ_SIZE);
  return pool.map((q) => ({ q, order: q.a.map((_, i) => i).sort(() => r() - 0.5) }));
}
/** Score a submission: answers are the original answer index chosen for each question id. */
export function scoreQuiz(answers: Record<string, number>) {
  const ids = Object.keys(answers).filter((k) => BANK.some((q) => q.id === k));
  if (ids.length !== QUIZ_SIZE) return null;
  const wrong = ids.map((k) => BANK.find((q) => q.id === k)!).filter((q) => answers[q.id] !== q.right);
  return { score: QUIZ_SIZE - wrong.length, of: QUIZ_SIZE, wrong };
}
/** When the next attempt is allowed (null = now). The first retry is immediate; after that, 24 hours apart. */
export function nextAttemptAt(u: Pick<PublicUser, 'quiz'>, now = Date.now()) {
  const at = u.quiz?.attempts ?? [];
  if (u.quiz?.passedAt || at.length < 2) return null;
  const t = new Date(at[at.length - 1]!.at).getTime() + RETEST_MS;
  return t > now ? new Date(t).toISOString() : null;
}

export type StepKey = 'status' | 'identity' | 'quiz' | 'cooling';
/** Where an investor is in onboarding. */
/** An investor statement lasts a year. After that they confirm it again before seeing deals. */
export const STATUS_MS = 365 * 24 * 60 * 60 * 1000;
export const statusCurrent = (u: Pick<PublicUser, 'investorCertifiedAt'>, now = Date.now()) => !!u.investorCertifiedAt && now - new Date(u.investorCertifiedAt).getTime() < STATUS_MS;
export const statusEnds = (u: Pick<PublicUser, 'investorCertifiedAt'>) => (u.investorCertifiedAt ? new Date(new Date(u.investorCertifiedAt).getTime() + STATUS_MS).toISOString() : '');

export function onboarding(u: PublicUser, now = Date.now()) {
  const status = statusCurrent(u, now);
  const identity = u.kyc?.status === 'verified';
  const quiz = !!u.quiz?.passedAt;
  const req = u.offerRequestedAt ? new Date(u.offerRequestedAt).getTime() : 0;
  const coolEnds = req ? req + COOLING_MS : 0;
  const cooled = !!req && now >= coolEnds;
  const confirmed = !!u.offerConfirmedAt;
  const steps: { key: StepKey; label: string; done: boolean }[] = [
    { key: 'status', label: 'Confirm your investor status', done: status },
    { key: 'identity', label: 'Verify your identity', done: identity },
    { key: 'quiz', label: 'Check you understand the risks', done: quiz },
    { key: 'cooling', label: 'Take 24 hours, then confirm', done: confirmed },
  ];
  return { steps, status, identity, quiz, requested: !!req, coolEnds: coolEnds ? new Date(coolEnds).toISOString() : '', cooled, confirmed, done: steps.every((s) => s.done) };
}
/** May this person see deal terms and invest? Team members always can. */
export const onboarded = (u: PublicUser) => u.role === 'irm' || (u.role === 'investor' && onboarding(u).done);
