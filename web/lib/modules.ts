// The list-style tools. Each one is a config: its fields, who can open it, who can add to it, and who sees which rows.
// One page (app/(platform)/t/[module]) and one set of actions serve them all. Pure: safe on server and client.
import type { Deal, PublicUser, Rec, Role } from './db/types';
import { gbp, money, pct, today } from './format';

export type FieldType = 'text' | 'long' | 'money' | 'number' | 'date' | 'datetime' | 'select' | 'url' | 'deal' | 'member' | 'bool';
export interface Field { k: string; label: string; type: FieldType; options?: readonly string[]; req?: boolean; list?: boolean; roles?: Role[]; help?: string; teamOnly?: boolean }
/** own: the author and the team. all: everyone who can open the tool. with: the author, any member named in a member field, and the team. */
export type Vis = 'own' | 'all' | 'with';
export interface Summary { stats?: [string, string, ('ok' | 'bad' | 'gold' | '')?][]; bars?: { title: string; rows: [string, number][]; money?: boolean }; table?: { title: string; head: string[]; rows: (string | number)[][] }; note?: string }
export interface Ctx { me: PublicUser; deals: Deal[]; users: Map<string, PublicUser> }
export interface Module {
  id: string; title: string; sub: string; noun: string;
  read: Role[]; write: Role[]; vis: Vis; fields: Field[];
  /** another member can book an open row (office hours, mentor slots) */
  bookable?: Role[];
  /** readers can message the author (listings, opportunities, services) */
  contact?: boolean;
  summary?: (rows: Rec[], c: Ctx) => Summary;
}

const ALL: Role[] = ['founder', 'investor', 'dealmaker', 'advisor', 'student', 'irm'];
const n = (r: Rec, k: string) => Number(r.data[k]) || 0;
const s = (r: Rec, k: string) => String(r.data[k] ?? '');
const byMonth = (rows: Rec[], dk: string, vk: string, pred: (r: Rec) => boolean = () => true): [string, number][] => {
  const m = new Map<string, number>();
  rows.filter(pred).forEach((r) => { const k = s(r, dk).slice(0, 7); if (k) m.set(k, (m.get(k) ?? 0) + n(r, vk)); });
  return [...m.entries()].sort().slice(-12).map(([k, v]) => [new Date(k + '-01T12:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }), v]);
};
const monthsAgo = (k: number) => { const d = new Date(today() + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - k); return d.toISOString().slice(0, 7); };

export const MODULES: Module[] = [
  /* ---------- founders ---------- */
  { id: 'treasury', title: 'Company treasury', sub: 'Money in and out of the company, with burn and runway worked out for you.', noun: 'entry', read: ['founder', 'irm'], write: ['founder'], vis: 'own',
    fields: [
      { k: 'type', label: 'Type', type: 'select', options: ['Spending', 'Funding received', 'Revenue', 'Other income'], req: true, list: true },
      { k: 'amount', label: 'Amount', type: 'money', req: true, list: true },
      { k: 'date', label: 'Date', type: 'date', req: true, list: true },
      { k: 'category', label: 'Category', type: 'select', options: ['Salaries', 'Contractors', 'Software', 'Marketing', 'Rent', 'Legal and accounting', 'Stock', 'Travel', 'Other'], list: true },
      { k: 'note', label: 'Note', type: 'text', list: true },
    ],
    summary: (rows) => {
      const inn = rows.filter((r) => s(r, 'type') !== 'Spending').reduce((a, r) => a + n(r, 'amount'), 0);
      const out = rows.filter((r) => s(r, 'type') === 'Spending').reduce((a, r) => a + n(r, 'amount'), 0);
      const recent = [1, 2, 3].map(monthsAgo);
      const burn = rows.filter((r) => s(r, 'type') === 'Spending' && recent.includes(s(r, 'date').slice(0, 7))).reduce((a, r) => a + n(r, 'amount'), 0) / 3;
      const bal = inn - out, runway = burn ? bal / burn : 0;
      const cats = new Map<string, number>(); rows.filter((r) => s(r, 'type') === 'Spending').forEach((r) => cats.set(s(r, 'category') || 'Other', (cats.get(s(r, 'category') || 'Other') ?? 0) + n(r, 'amount')));
      return { stats: [['Cash balance', gbp(bal), bal < 0 ? 'bad' : ''], ['Monthly burn (last 3 months)', gbp(burn)], ['Runway', burn ? `${runway.toFixed(1)} months` : '—', burn && runway < 6 ? 'bad' : burn ? 'ok' : ''], ['Total spent', gbp(out)]],
        bars: { title: 'Spending by category', rows: [...cats.entries()].sort((a, b) => b[1] - a[1]), money: true } };
    } },
  { id: 'financials', title: 'Financials', sub: 'Monthly figures investors ask for. The team sees them when reviewing your deal.', noun: 'month', read: ['founder', 'irm'], write: ['founder'], vis: 'own',
    fields: [
      { k: 'month', label: 'Month', type: 'date', req: true, list: true, help: 'Any day in the month' },
      { k: 'revenue', label: 'Revenue', type: 'money', list: true },
      { k: 'costs', label: 'Costs', type: 'money', list: true },
      { k: 'customers', label: 'Paying customers', type: 'number', list: true },
      { k: 'note', label: 'What happened', type: 'text', list: true },
    ],
    summary: (rows) => {
      const sorted = [...rows].sort((a, b) => s(a, 'month').localeCompare(s(b, 'month')));
      const last = sorted.at(-1), prev = sorted.at(-2);
      const growth = last && prev && n(prev, 'revenue') ? ((n(last, 'revenue') - n(prev, 'revenue')) / n(prev, 'revenue')) * 100 : 0;
      return { stats: [['Latest monthly revenue', last ? gbp(n(last, 'revenue')) : '—'], ['Month-on-month growth', prev ? pct(growth) : '—', growth > 0 ? 'ok' : growth < 0 ? 'bad' : ''], ['Latest profit', last ? gbp(n(last, 'revenue') - n(last, 'costs')) : '—'], ['Customers', last ? String(n(last, 'customers')) : '—']],
        bars: { title: 'Revenue by month', rows: byMonth(rows, 'month', 'revenue'), money: true } };
    } },
  { id: 'captable', title: 'Cap table', sub: 'Who owns what, and what it looks like after your Dealflo round.', noun: 'holding', read: ['founder', 'irm'], write: ['founder'], vis: 'own',
    fields: [
      { k: 'holder', label: 'Shareholder', type: 'text', req: true, list: true },
      { k: 'class', label: 'Class', type: 'select', options: ['Ordinary', 'Preferred', 'Option pool', 'SAFE / ASA (not converted)'], list: true },
      { k: 'shares', label: 'Shares', type: 'number', req: true, list: true },
      { k: 'invested', label: 'Amount invested', type: 'money', list: true },
    ],
    summary: (rows, c) => {
      const total = rows.filter((r) => !s(r, 'class').startsWith('SAFE')).reduce((a, r) => a + n(r, 'shares'), 0);
      const deal = c.deals.find((d) => d.founderId === c.me.id && ['live', 'closing', 'review', 'draft'].includes(d.status) && d.valuation && d.round);
      // Treats the deal's valuation as pre-money: new shares = existing × round ÷ pre-money.
      const newShares = deal && total ? Math.round((total * deal.round) / deal.valuation) : 0;
      const after = total + newShares;
      const tableRows: (string | number)[][] = rows.filter((r) => !s(r, 'class').startsWith('SAFE')).sort((a, b) => n(b, 'shares') - n(a, 'shares'))
        .map((r) => [s(r, 'holder'), s(r, 'class'), n(r, 'shares').toLocaleString('en-GB'), pct(total ? (n(r, 'shares') / total) * 100 : 0), after ? pct((n(r, 'shares') / after) * 100) : '—']);
      if (newShares) tableRows.push([`Dealflo SPV (${deal!.company} round)`, 'Ordinary', newShares.toLocaleString('en-GB'), '—', pct((newShares / after) * 100)]);
      return { stats: [['Shares in issue', total.toLocaleString('en-GB')], ['Holders', String(rows.length)], ...(deal ? [[`After ${money(deal.round)} at ${money(deal.valuation)} pre-money`, `${after.toLocaleString('en-GB')} shares`] as [string, string]] : [])],
        table: { title: 'Ownership now and after the round', head: ['Holder', 'Class', 'Shares', 'Now', 'After round'], rows: tableRows },
        note: deal ? 'The SPV appears as one line on your cap table, however many investors are in it. SAFEs and ASAs are left out until they convert.' : 'Add a deal with a round size and valuation to see the cap table after the round.' };
    } },
  { id: 'ip', title: 'IP assets', sub: 'Patents, trademarks and other IP the company owns, with renewal dates.', noun: 'asset', read: ['founder', 'irm'], write: ['founder'], vis: 'own',
    fields: [
      { k: 'name', label: 'Name', type: 'text', req: true, list: true },
      { k: 'kind', label: 'Type', type: 'select', options: ['Patent', 'Trademark', 'Registered design', 'Copyright', 'Software', 'Know-how'], list: true },
      { k: 'ref', label: 'Number or reference', type: 'text', list: true },
      { k: 'status', label: 'Status', type: 'select', options: ['Filed', 'Pending', 'Granted', 'Expired'], list: true },
      { k: 'where', label: 'Where it applies', type: 'text', list: true },
      { k: 'renewal', label: 'Next renewal', type: 'date', list: true },
    ],
    summary: (rows) => { const soon = rows.filter((r) => s(r, 'renewal') && s(r, 'renewal') <= monthsAgo(-3) + '-31' && s(r, 'renewal') >= today()).length;
      return { stats: [['Assets', String(rows.length)], ['Granted', String(rows.filter((r) => s(r, 'status') === 'Granted').length), 'ok'], ['Renewals in the next 3 months', String(soon), soon ? 'gold' : '']] }; } },
  { id: 'ipoffer', title: 'IP royalty offerings', sub: 'Offer investors a share of royalties from your IP instead of shares.', noun: 'offering', read: ['founder', 'investor', 'irm'], write: ['founder'], vis: 'all', contact: true,
    fields: [
      { k: 'asset', label: 'IP asset', type: 'text', req: true, list: true },
      { k: 'royalty', label: 'Royalty share offered (%)', type: 'number', req: true, list: true },
      { k: 'raise', label: 'Raising', type: 'money', req: true, list: true },
      { k: 'min', label: 'Minimum ticket', type: 'money', list: true },
      { k: 'term', label: 'Term (years)', type: 'number', list: true },
      { k: 'about', label: 'About the IP and how it earns', type: 'long' },
      { k: 'status', label: 'Status', type: 'select', options: ['Open', 'Closed'], list: true },
    ] },
  { id: 'royalties', title: 'Royalty payments', sub: 'Royalties paid to investors on your IP offerings.', noun: 'payment', read: ['founder', 'irm'], write: ['founder'], vis: 'own',
    fields: [
      { k: 'offering', label: 'Offering', type: 'text', req: true, list: true },
      { k: 'period', label: 'Period', type: 'text', list: true, help: 'e.g. Q1 2027' },
      { k: 'revenue', label: 'Revenue from the IP', type: 'money', list: true },
      { k: 'paid', label: 'Royalty paid', type: 'money', req: true, list: true },
      { k: 'date', label: 'Paid on', type: 'date', list: true },
    ],
    summary: (rows) => ({ stats: [['Paid to investors', gbp(rows.reduce((a, r) => a + n(r, 'paid'), 0))], ['Payments', String(rows.length)]], bars: { title: 'Royalties by month', rows: byMonth(rows, 'date', 'paid'), money: true } }) },
  { id: 'opps', title: 'Opportunities', sub: 'Work founders need help with. Advisors: message the poster to put yourself forward.', noun: 'opportunity', read: ['founder', 'advisor', 'irm'], write: ['founder', 'irm'], vis: 'all', contact: true,
    fields: [
      { k: 'need', label: 'What you need', type: 'text', req: true, list: true },
      { k: 'kind', label: 'Area', type: 'select', options: ['Legal', 'Tax and accounting', 'Finance', 'Marketing', 'Hiring', 'Product', 'Other'], list: true },
      { k: 'budget', label: 'Budget', type: 'money', list: true },
      { k: 'by', label: 'Needed by', type: 'date', list: true },
      { k: 'detail', label: 'Detail', type: 'long' },
      { k: 'status', label: 'Status', type: 'select', options: ['Open', 'Filled'], list: true },
    ] },
  { id: 'negotiations', title: 'Negotiations', sub: 'Terms being agreed with another member, in one place.', noun: 'negotiation', read: ['founder', 'investor', 'advisor', 'irm'], write: ['founder', 'investor', 'advisor', 'irm'], vis: 'with',
    fields: [
      { k: 'with', label: 'With', type: 'member', req: true, list: true },
      { k: 'topic', label: 'Topic', type: 'text', req: true, list: true },
      { k: 'deal', label: 'Deal', type: 'deal', list: true },
      { k: 'terms', label: 'Terms on the table', type: 'long' },
      { k: 'status', label: 'Status', type: 'select', options: ['Open', 'Agreed', 'Declined'], list: true },
    ] },

  /* ---------- investors ---------- */
  { id: 'ipinvest', title: 'My IP investments', sub: 'Royalty investments you hold and what they have paid.', noun: 'investment', read: ['investor', 'irm'], write: ['investor'], vis: 'own',
    fields: [
      { k: 'offering', label: 'Offering', type: 'text', req: true, list: true },
      { k: 'amount', label: 'Invested', type: 'money', req: true, list: true },
      { k: 'date', label: 'Date', type: 'date', list: true },
      { k: 'received', label: 'Royalties received so far', type: 'money', list: true },
    ],
    summary: (rows) => { const inv = rows.reduce((a, r) => a + n(r, 'amount'), 0), rec = rows.reduce((a, r) => a + n(r, 'received'), 0);
      return { stats: [['Invested', gbp(inv)], ['Received', gbp(rec), 'ok'], ['Paid back', inv ? pct((rec / inv) * 100) : '—']] }; } },
  { id: 'secondary', title: 'Secondary market', sub: 'Holdings members want to sell. Message the seller; the team handles any transfer.', noun: 'listing', read: ['investor', 'irm'], write: ['investor'], vis: 'all', contact: true,
    fields: [
      { k: 'what', label: 'Selling', type: 'select', options: ['Shares', 'IP royalty'], req: true, list: true },
      { k: 'company', label: 'Company or offering', type: 'text', req: true, list: true },
      { k: 'amount', label: 'Original investment', type: 'money', list: true },
      { k: 'price', label: 'Asking price', type: 'money', req: true, list: true },
      { k: 'note', label: 'Note for buyers', type: 'long' },
      { k: 'status', label: 'Status', type: 'select', options: ['Open', 'Under offer', 'Sold', 'Withdrawn'], list: true },
    ],
    summary: () => ({ note: 'Listings are notices only. Any sale needs the company’s consent under its articles, and the team completes the transfer. SEIS/EIS relief can be withdrawn if shares are sold within three years.' }) },

  /* ---------- advisors ---------- */
  { id: 'services', title: 'Services and rates', sub: 'What you offer founders and what it costs. Founders find you here.', noun: 'service', read: ['founder', 'advisor', 'investor', 'irm'], write: ['advisor'], vis: 'all', contact: true,
    fields: [
      { k: 'service', label: 'Service', type: 'text', req: true, list: true },
      { k: 'area', label: 'Area', type: 'select', options: ['Legal', 'Tax and accounting', 'Finance', 'Marketing', 'Hiring', 'Product', 'Other'], list: true },
      { k: 'rate', label: 'Rate', type: 'money', list: true },
      { k: 'unit', label: 'Per', type: 'select', options: ['hour', 'day', 'project', 'month'], list: true },
      { k: 'about', label: 'Description', type: 'long' },
    ] },
  { id: 'hours', title: 'Office hours', sub: 'Free slots founders and students can book with you.', noun: 'slot', read: ['founder', 'student', 'advisor', 'irm'], write: ['advisor', 'irm'], vis: 'all', bookable: ['founder', 'student'],
    fields: [
      { k: 'when', label: 'When', type: 'datetime', req: true, list: true },
      { k: 'mins', label: 'Minutes', type: 'number', list: true },
      { k: 'topic', label: 'Topic', type: 'text', list: true },
      { k: 'link', label: 'Video link', type: 'url' },
    ] },
  { id: 'clients', title: 'My clients', sub: 'Clients you look after. Invite them with your referral link so their investments show here.', noun: 'client', read: ['advisor', 'irm'], write: ['advisor'], vis: 'own',
    fields: [
      { k: 'name', label: 'Name', type: 'text', req: true, list: true },
      { k: 'company', label: 'Company', type: 'text', list: true },
      { k: 'email', label: 'Email', type: 'text', list: true },
      { k: 'kind', label: 'Type', type: 'select', options: ['Investor', 'Founder', 'Other'], list: true },
      { k: 'note', label: 'Notes', type: 'long' },
    ] },
  { id: 'invoices', title: 'Invoices', sub: 'Invoices to members for your work. They see the ones addressed to them.', noun: 'invoice', read: ['advisor', 'founder', 'irm'], write: ['advisor'], vis: 'with',
    fields: [
      { k: 'with', label: 'Bill to', type: 'member', req: true, list: true, roles: ['founder', 'investor'] },
      { k: 'what', label: 'For', type: 'text', req: true, list: true },
      { k: 'amount', label: 'Amount', type: 'money', req: true, list: true },
      { k: 'due', label: 'Due', type: 'date', list: true },
      { k: 'status', label: 'Status', type: 'select', options: ['Draft', 'Sent', 'Paid', 'Overdue'], list: true },
    ],
    summary: (rows) => ({ stats: [['Outstanding', gbp(rows.filter((r) => ['Sent', 'Overdue'].includes(s(r, 'status'))).reduce((a, r) => a + n(r, 'amount'), 0)), 'gold'], ['Paid', gbp(rows.filter((r) => s(r, 'status') === 'Paid').reduce((a, r) => a + n(r, 'amount'), 0)), 'ok'], ['Overdue', String(rows.filter((r) => s(r, 'status') === 'Overdue' || (s(r, 'status') === 'Sent' && s(r, 'due') && s(r, 'due') < today())).length), 'bad']] }) },

  /* ---------- students ---------- */
  { id: 'analyses', title: 'Deal analyses', sub: 'Write up a live deal the way an analyst would. The team grades it and gives feedback.', noun: 'analysis', read: ['student', 'irm'], write: ['student'], vis: 'own',
    fields: [
      { k: 'deal', label: 'Deal', type: 'deal', req: true, list: true },
      { k: 'thesis', label: 'Your thesis', type: 'long', req: true },
      { k: 'risks', label: 'Main risks', type: 'long' },
      { k: 'score', label: 'Your score (1–10)', type: 'number', list: true },
      { k: 'call', label: 'Your call', type: 'select', options: ['Invest', 'Pass', 'Need more information'], list: true },
      { k: 'grade', label: 'Grade', type: 'select', options: ['A', 'B', 'C', 'Resubmit'], list: true, teamOnly: true },
      { k: 'feedback', label: 'Team feedback', type: 'long', teamOnly: true },
    ],
    summary: (rows) => ({ stats: [['Analyses', String(rows.length)], ['Graded', String(rows.filter((r) => s(r, 'grade')).length)], ['A grades', String(rows.filter((r) => s(r, 'grade') === 'A').length), 'ok']] }) },
  { id: 'mentors', title: 'Mentor sessions', sub: 'Book time with a mentor from the team or the advisor network.', noun: 'session', read: ['student', 'advisor', 'irm'], write: ['advisor', 'irm'], vis: 'all', bookable: ['student'],
    fields: [
      { k: 'when', label: 'When', type: 'datetime', req: true, list: true },
      { k: 'topic', label: 'Topic', type: 'text', req: true, list: true },
      { k: 'mins', label: 'Minutes', type: 'number', list: true },
      { k: 'link', label: 'Video link', type: 'url' },
    ] },
  { id: 'cases', title: 'Case studies', sub: 'Real rounds, what happened and what to learn from them.', noun: 'case study', read: ['student', 'dealmaker', 'irm', 'founder', 'investor'], write: ['irm'], vis: 'all',
    fields: [
      { k: 'title', label: 'Title', type: 'text', req: true, list: true },
      { k: 'sector', label: 'Sector', type: 'text', list: true },
      { k: 'story', label: 'What happened', type: 'long', req: true },
      { k: 'lesson', label: 'The lesson', type: 'text', list: true },
      { k: 'link', label: 'Read more', type: 'url' },
    ] },
  { id: 'library', title: 'Library', sub: 'Guides and reading the team recommends.', noun: 'item', read: ALL, write: ['irm'], vis: 'all',
    fields: [
      { k: 'title', label: 'Title', type: 'text', req: true, list: true },
      { k: 'topic', label: 'Topic', type: 'select', options: ['Raising', 'Investing', 'Tax relief', 'Dealmaking', 'Legal', 'Valuation', 'Other'], list: true },
      { k: 'url', label: 'Link', type: 'url', list: true },
      { k: 'summary', label: 'Summary', type: 'long' },
    ] },

  /* ---------- everyone ---------- */
  { id: 'videos', title: 'Videos', sub: 'Founder pitches, interviews and how-tos.', noun: 'video', read: ALL, write: ['founder', 'irm'], vis: 'all',
    fields: [
      { k: 'title', label: 'Title', type: 'text', req: true, list: true },
      { k: 'url', label: 'Video link (YouTube, Vimeo or Loom)', type: 'url', req: true, list: true },
      { k: 'kind', label: 'Type', type: 'select', options: ['Pitch', 'Interview', 'How-to', 'Event'], list: true },
      { k: 'deal', label: 'Deal', type: 'deal', list: true },
    ] },
  { id: 'calls', title: 'Video calls', sub: 'Calls you have set up with other members.', noun: 'call', read: ALL, write: ALL, vis: 'with',
    fields: [
      { k: 'with', label: 'With', type: 'member', req: true, list: true },
      { k: 'when', label: 'When', type: 'datetime', req: true, list: true },
      { k: 'topic', label: 'Topic', type: 'text', list: true },
      { k: 'link', label: 'Google Meet or Zoom link', type: 'url', list: true },
      { k: 'status', label: 'Status', type: 'select', options: ['Proposed', 'Confirmed', 'Done', 'Cancelled'], list: true },
    ] },
  { id: 'posts', title: 'Posts', sub: 'Share news with the community.', noun: 'post', read: ALL, write: ALL, vis: 'all',
    fields: [{ k: 'text', label: 'Post', type: 'long', req: true, list: true }, { k: 'link', label: 'Link', type: 'url' }] },
  { id: 'news', title: 'News', sub: 'Market news the team thinks is worth reading.', noun: 'story', read: ALL, write: ['irm'], vis: 'all',
    fields: [{ k: 'title', label: 'Headline', type: 'text', req: true, list: true }, { k: 'url', label: 'Link', type: 'url', list: true }, { k: 'date', label: 'Date', type: 'date', list: true }, { k: 'summary', label: 'Why it matters', type: 'long' }] },

  /* ---------- team ---------- */
  { id: 'contracts', title: 'Contracts', sub: 'Agreements with partners, dealmakers, advisors and clients.', noun: 'contract', read: ['irm'], write: ['irm'], vis: 'all',
    fields: [
      { k: 'party', label: 'Party', type: 'text', req: true, list: true },
      { k: 'member', label: 'Member (if on Dealflo)', type: 'member' },
      { k: 'kind', label: 'Type', type: 'select', options: ['Partner agreement', 'Engagement letter', 'Dealmaker agreement', 'NDA', 'Other'], list: true },
      { k: 'status', label: 'Status', type: 'select', options: ['Draft', 'Sent', 'Signed', 'Expired'], list: true },
      { k: 'signed', label: 'Signed on', type: 'date', list: true },
      { k: 'ends', label: 'Ends', type: 'date', list: true },
      { k: 'link', label: 'Document link', type: 'url' },
    ],
    summary: (rows) => ({ stats: [['Signed', String(rows.filter((r) => s(r, 'status') === 'Signed').length), 'ok'], ['Waiting for signature', String(rows.filter((r) => s(r, 'status') === 'Sent').length), 'gold'], ['Ending in 60 days', String(rows.filter((r) => s(r, 'ends') && s(r, 'ends') >= today() && s(r, 'ends') <= new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10)).length)]] }) },
  { id: 'connections', title: 'Connections', sub: 'Introductions the team has made between members.', noun: 'connection', read: ['irm'], write: ['irm'], vis: 'all',
    fields: [
      { k: 'a', label: 'Member', type: 'member', req: true, list: true },
      { k: 'b', label: 'Introduced to', type: 'member', req: true, list: true },
      { k: 'why', label: 'Why', type: 'text', list: true },
      { k: 'status', label: 'Outcome', type: 'select', options: ['Introduced', 'Met', 'Working together', 'No fit'], list: true },
    ] },
];

export const MODULE = new Map(MODULES.map((m) => [m.id, m]));

/** Whether this member may see this row. */
export function canSee(m: Module, r: Rec, me: PublicUser): boolean {
  if (me.role === 'irm' || r.userId === me.id) return true;
  if (!m.read.includes(me.role)) return false;
  if (m.vis === 'all') return true;
  if (m.vis === 'with') return m.fields.some((f) => f.type === 'member' && r.data[f.k] === me.id);
  return false;
}
export const canWrite = (m: Module, me: PublicUser) => m.write.includes(me.role);
export const canEdit = (r: Rec, me: PublicUser) => r.userId === me.id || me.role === 'irm';
/** Embeddable player address for a YouTube, Vimeo or Loom link; empty if it isn't one. */
export function embedUrl(url: string): string {
  const y = url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,20})/); if (y) return `https://www.youtube-nocookie.com/embed/${y[1]}`;
  const v = url.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d{5,12})/); if (v) return `https://player.vimeo.com/video/${v[1]}`;
  const l = url.match(/^https:\/\/(?:www\.)?loom\.com\/share\/([a-f0-9]{16,40})/); if (l) return `https://www.loom.com/embed/${l[1]}`;
  return '';
}
