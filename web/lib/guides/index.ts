// The public guides, listed at /learn: fact articles on SEIS, EIS and private investing.
// To add one, copy an entry in tax.ts, investing.ts or founders.ts, give it a new slug and list its sources.
// The index, page and sitemap pick it up. Give each guide its own question: Google's spam policy covers near-copies.
// Keep them factual: no real deals, no forecasts and no "invest now". Check figures each tax year, then change CHECKED.
import { FOUNDERS } from './founders';
import { INVESTING } from './investing';
import { TAX } from './tax';
import type { Guide, Topic } from './types';

export type { Block, Guide, Topic } from './types';

export const TOPICS: { id: Topic; name: string; line: string }[] = [
  { id: 'investors', name: 'SEIS and EIS for investors', line: 'What the reliefs are worth, how to claim them and how they can be lost.' },
  { id: 'investing', name: 'New to private investing', line: 'How it works, what to check and how you might get your money back.' },
  { id: 'founders', name: 'For founders', line: 'Whether your company qualifies, and how to raise a round.' },
  { id: 'facts', name: 'Facts and figures', line: 'The numbers, and what has changed.' },
];

// The order readers see within each topic.
const ORDER = [
  'seis-vs-eis', 'how-seis-relief-works', 'how-eis-relief-works', 'how-to-claim', 'tax-year-deadline', 'carry-back', 'seis3-eis3-certificates',
  'capital-gains', 'when-a-company-fails', 'losing-relief', 'nominees-spvs-and-funds', 'over-100k', 'inheritance-tax', 'eis-or-vct', 'knowledge-intensive-companies',
  'checks-before-you-invest', 'who-can-invest', 'what-is-an-spv', 'share-dilution', 'getting-your-money-back',
  'first-funding-round', 'seis-company-rules', 'eis-company-rules', 'trades-that-dont-qualify', 'advance-assurance', 'startup-valuation', 'term-sheets', 'safe-asa-or-convertible-loan',
  'seis-eis-in-numbers', 'autumn-budget-2026',
];
const place = (g: Guide) => { const i = ORDER.indexOf(g.slug); return i < 0 ? ORDER.length : i; };

export const GUIDES: Guide[] = [...TAX, ...INVESTING, ...FOUNDERS].sort((a, b) => place(a) - place(b));

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);

/** A heading's anchor, e.g. "How to claim" becomes "how-to-claim". */
export const anchor = (h: string) => h.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
