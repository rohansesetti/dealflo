// Free public tools at /learn, and which one each guide offers. Sums only: no fees or prices appear in any of them.
import { GUIDES } from './guides';

export type ToolId = 'raise-calculator' | 'returns-calculator' | 'spread-calculator' | 'investor-ready-checklist' | 'investment-checklist' | 'tax-calculator';
export interface Tool { id: ToolId; kind: 'Calculator' | 'Checklist'; title: string; line: string; href: string; offer: string; audience: 'investor' | 'founder' }

export const TOOLS: Tool[] = [
  { id: 'tax-calculator', kind: 'Calculator', audience: 'investor', title: 'SEIS and EIS tax relief', line: 'What an investment could take off this year’s tax bill, or last year’s.', href: '/seis#calculator', offer: 'Work out your own relief' },
  { id: 'returns-calculator', kind: 'Calculator', audience: 'investor', title: 'What you could lose or get back', line: 'One investment, from total loss to a sale, with tax relief included.', href: '/learn/returns-calculator', offer: 'Try it with your own numbers' },
  { id: 'spread-calculator', kind: 'Calculator', audience: 'investor', title: 'Spreading your money', line: 'If some of your companies fail, what the others need to return.', href: '/learn/spread-calculator', offer: 'See why spreading your money matters' },
  { id: 'raise-calculator', kind: 'Calculator', audience: 'founder', title: 'Raise and dilution', line: 'How much of your company a round sells, and who owns what afterwards.', href: '/learn/raise-calculator', offer: 'See what a round does to your shares' },
  { id: 'investor-ready-checklist', kind: 'Checklist', audience: 'founder', title: 'Is your company ready to raise?', line: 'The eight areas we score, as 24 things to tick off.', href: '/learn/investor-ready-checklist', offer: 'Check how ready you are' },
  { id: 'investment-checklist', kind: 'Checklist', audience: 'investor', title: 'Before you invest', line: '20 questions to answer about any private deal, ours included.', href: '/learn/investment-checklist', offer: 'Take the checklist with you' },
];
export const toolById = (id: string) => TOOLS.find((t) => t.id === id);

const OFFERS: Record<ToolId, string[]> = {
  'tax-calculator': ['seis-vs-eis', 'how-seis-relief-works', 'how-eis-relief-works', 'how-to-claim', 'tax-year-deadline', 'carry-back', 'seis3-eis3-certificates', 'capital-gains', 'over-100k', 'knowledge-intensive-companies', 'autumn-budget-2026', 'seis-eis-in-numbers'],
  'returns-calculator': ['when-a-company-fails', 'getting-your-money-back', 'eis-or-vct', 'losing-relief', 'inheritance-tax'],
  'spread-calculator': ['checks-before-you-invest'],
  'raise-calculator': ['share-dilution', 'startup-valuation', 'term-sheets', 'safe-asa-or-convertible-loan'],
  'investor-ready-checklist': ['first-funding-round', 'seis-company-rules', 'eis-company-rules', 'trades-that-dont-qualify', 'advance-assurance'],
  'investment-checklist': ['who-can-invest', 'what-is-an-spv', 'nominees-spvs-and-funds'],
};
const bySlug = new Map((Object.entries(OFFERS) as [ToolId, string[]][]).flatMap(([id, slugs]) => slugs.map((s) => [s, id] as const)));
const without = GUIDES.filter((g) => !bySlug.has(g.slug)).map((g) => g.slug);
if (without.length) throw new Error(`Give these guides a tool in lib/tools.ts: ${without.join(', ')}`);
/** The tool offered inside a guide. */
export const offerFor = (slug: string) => toolById(bySlug.get(slug)!)!;

export const CHECKLISTS: Record<'investor-ready-checklist' | 'investment-checklist', { heading: string; items: string[] }[]> = {
  'investor-ready-checklist': [
    { heading: 'Team', items: ['Each founder’s role and time commitment is written down.', 'Founders’ shares are agreed, with vesting.', 'You know which hire comes next, and why.'] },
    { heading: 'Market', items: ['You can name your first type of customer in one sentence.', 'Your market size is built from customers and prices, not a headline figure.', 'You can explain what people use today instead of you.'] },
    { heading: 'Product', items: ['An investor can see it working, live or on video.', 'The company, not a founder or contractor, owns what’s been built.', 'You know what the money will let you build next.'] },
    { heading: 'Traction', items: ['You have proof that people want it: sales, pilots or a waiting list.', 'Your key numbers are tracked monthly.', 'Two customers would speak to an investor.'] },
    { heading: 'Financials', items: ['You have a forecast you can explain line by line.', 'You know how many months of cash are left.', 'Your Companies House accounts are filed and match your deck.'] },
    { heading: 'Legal', items: ['Contracts are signed with staff, suppliers and customers.', 'Your cap table is up to date and includes options.', 'You’ve checked whether you qualify for SEIS or EIS.'] },
    { heading: 'Round terms', items: ['You know how much you’re raising and what it pays for.', 'You can explain your valuation.', 'You’ve set a minimum, so you know when the round can close.'] },
    { heading: 'Data room', items: ['Key documents are in one folder with clear names.', 'Nothing private about customers or staff is in there by mistake.', 'Your deck, forecast and documents all show the same numbers.'] },
  ],
  'investment-checklist': [
    { heading: 'You', items: ['I could lose all of this money and be fine.', 'I won’t need it for many years.', 'It keeps my high-risk investments under 10% of what I own.', 'I’d still do it without the tax relief.'] },
    { heading: 'The company', items: ['I’ve looked it up at Companies House.', 'I know who pays it today, and how many customers it has.', 'I know how many months of cash it will have after this round.', 'I’ve looked into the founders’ past companies.', 'I can say what has to go right for it to work.'] },
    { heading: 'The deal', items: ['I know what share of the company I’m getting.', 'I know what kind of shares they are, and who gets paid before me.', 'I know what happens to my share when it raises again.', 'I’ve seen every fee, including any taken at the end.', 'I know when my money moves, and what happens if the round doesn’t fill.'] },
    { heading: 'How it’s held', items: ['I know whose name the shares will be in.', 'I know who votes, and who decides when to sell.', 'The firm offering it is on the FCA register, or I know which firm approved it.'] },
    { heading: 'Tax relief', items: ['I’ve seen HMRC’s advance assurance for this round.', 'I know whether my shares are SEIS, EIS or neither.', 'I owe enough income tax to use the relief.'] },
  ],
};
