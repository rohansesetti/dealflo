// Where each guide lives on the public site. Every guide has one home page, shown beside the part of the page it explains.
// Adding a guide? Put its slug in one group here: the build stops if a guide has no home or has two.
import { GUIDES } from './index';

export type Page = 'investors' | 'founders' | 'partners' | 'seis';
export interface Group { title: string; line: string; slugs: string[] }

export const PAGES: Record<Page, { name: string; href: string; signup: string; cta: string }> = {
  investors: { name: 'Investors', href: '/for/investors', signup: '/signup?role=investor', cta: 'See deals we’ve already checked' },
  founders: { name: 'Founders', href: '/for/founders', signup: '/signup?role=founder', cta: 'Get your round ready to raise' },
  partners: { name: 'Partners', href: '/for/partners', signup: '/signup?role=partner', cta: 'Bring your clients to Dealflo' },
  seis: { name: 'SEIS and EIS', href: '/seis', signup: '/signup?role=investor', cta: 'See which deals come with tax relief' },
};

export const PLACES: Record<Page, Group[]> = {
  investors: [
    { title: 'Before you invest', line: 'Find out whether you can invest, and what to look at first.', slugs: ['who-can-invest', 'checks-before-you-invest'] },
    { title: 'How you hold the shares', line: 'Who owns what when a group invests together.', slugs: ['what-is-an-spv', 'nominees-spvs-and-funds'] },
    { title: 'After you invest', line: 'What happens to your stake, for better or worse.', slugs: ['share-dilution', 'getting-your-money-back', 'when-a-company-fails'] },
  ],
  founders: [
    { title: 'Check you qualify', line: 'SEIS and EIS can make your round easier to fill, if your company fits.', slugs: ['seis-company-rules', 'eis-company-rules', 'trades-that-dont-qualify', 'advance-assurance'] },
    { title: 'Agree your terms', line: 'Know what each number and clause costs you.', slugs: ['startup-valuation', 'term-sheets', 'safe-asa-or-convertible-loan'] },
    { title: 'Run the round', line: 'The whole process, from plan to paperwork.', slugs: ['first-funding-round'] },
  ],
  partners: [
    { title: 'Clients with a big tax bill', line: 'High earners, and anyone who has just sold something.', slugs: ['over-100k', 'capital-gains'] },
    { title: 'Clients planning ahead', line: 'Passing wealth on, and choosing between schemes.', slugs: ['inheritance-tax', 'eis-or-vct'] },
    { title: 'What’s changed', line: 'The latest rules, in plain English.', slugs: ['autumn-budget-2026'] },
  ],
  seis: [
    { title: 'How the relief works', line: 'What you get back, and which scheme a company can use.', slugs: ['seis-vs-eis', 'how-seis-relief-works', 'how-eis-relief-works', 'knowledge-intensive-companies'] },
    { title: 'Claiming it', line: 'Dates, certificates and last year’s tax bill.', slugs: ['how-to-claim', 'tax-year-deadline', 'carry-back', 'seis3-eis3-certificates'] },
    { title: 'Know the limits', line: 'How relief is lost, and how many people use it.', slugs: ['losing-relief', 'seis-eis-in-numbers'] },
  ],
};

const homes = new Map<string, Page>();
for (const [page, groups] of Object.entries(PLACES) as [Page, Group[]][]) for (const slug of groups.flatMap((g) => g.slugs)) {
  if (homes.has(slug)) throw new Error(`Guide "${slug}" is listed twice in lib/guides/places.ts`);
  if (!GUIDES.some((g) => g.slug === slug)) throw new Error(`lib/guides/places.ts lists "${slug}", which isn't a guide`);
  homes.set(slug, page);
}
const homeless = GUIDES.filter((g) => !homes.has(g.slug)).map((g) => g.slug);
if (homeless.length) throw new Error(`Give these guides a home in lib/guides/places.ts: ${homeless.join(', ')}`);

/** The page a guide belongs to. */
export const homeOf = (slug: string) => PAGES[homes.get(slug) ?? 'investors'];
