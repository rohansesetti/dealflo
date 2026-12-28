import 'server-only';
// Demo mode, for previewing the app (for example in GitHub Codespaces). Never on in production.
// Every company, person and figure here is invented.
import { randomUUID } from 'node:crypto';
import { db, nowIso, type Col, type Deal, type DealFacts, type Pitch, type PitchSlide, type User } from './db';
import { money } from './format';
import { hashPassword } from './auth';

/** On only with DEALFLO_DEMO=1, and never on a real production server: a production build is allowed only inside GitHub Codespaces. */
export const demoMode = () => process.env.DEALFLO_DEMO === '1' && (process.env.NODE_ENV !== 'production' || process.env.CODESPACES === 'true');
export const DEMO_PASSWORD = 'dealflo-demo-1';

export const DEMO_ACCOUNTS: { key: string; email: string; name: string; label: string }[] = [
  { key: 'admin', email: 'admin@demo.dealflo.uk', name: 'Priya Shah', label: 'Team admin: admin portal, requests, every deal' },
  { key: 'team', email: 'team@demo.dealflo.uk', name: 'Tom Ellis', label: 'Team member (not an admin)' },
  { key: 'investor', email: 'investor@demo.dealflo.uk', name: 'Hannah Brooks', label: 'Investor, set up, with a portfolio' },
  { key: 'newinvestor', email: 'new@demo.dealflo.uk', name: 'Sam Okafor', label: 'New investor, not set up yet' },
  { key: 'founder', email: 'founder@demo.dealflo.uk', name: 'Leah Morgan', label: 'Founder raising on Dealflo' },
  { key: 'dealmaker', email: 'dealmaker@demo.dealflo.uk', name: 'Marcus Reid', label: 'Dealmaker running a syndicate' },
  { key: 'accountant', email: 'accountant@demo.dealflo.uk', name: 'Ruth Adeyemi', label: 'Partner firm: accountant' },
  { key: 'rnd', email: 'rnd@demo.dealflo.uk', name: 'Owen Price', label: 'Partner firm: R&D and grants' },
  { key: 'advisor', email: 'advisor@demo.dealflo.uk', name: 'Claire Whitfield', label: 'Advisor' },
  { key: 'student', email: 'student@demo.dealflo.uk', name: 'Jas Kaur', label: 'Student' },
];

const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString();
const date = (n: number) => day(n).slice(0, 10);

/** Wipes the demo store and loads the sample data. */
export async function seedDemo(): Promise<void> {
  if (!demoMode()) throw new Error('Demo mode is off.');
  const d = db();
  const cols: Col[] = ['records', 'users', 'sessions', 'emails', 'deals', 'docs', 'ndas', 'commits', 'views', 'questions', 'saved', 'tickets', 'syndicates', 'events', 'rsvps', 'partnerFees', 'rnd', 'daystats', 'audit', 'outbox', 'errors', 'settings', 'onetime', 'alerts', 'requests', 'messages', 'threads'];
  for (const c of cols) for (const r of await d.list(c)) await d.remove(c, (r as { id: string }).id);

  const hash = await hashPassword(DEMO_PASSWORD);
  const id: Record<string, string> = {};
  const base = (key: string, extra: Partial<User>): User => {
    const a = DEMO_ACCOUNTS.find((x) => x.key === key)!;
    id[key] = id[key] ?? randomUUID();
    return { id: id[key]!, email: a.email, name: a.name, role: 'investor', org: '', passwordHash: hash, createdAt: day(-20), emailVerifiedAt: day(-20), lastLoginAt: day(-1), ...extra };
  };
  for (const k of DEMO_ACCOUNTS.map((a) => a.key)) id[k] = randomUUID();
  const onboardedInvestor: Partial<User> = { investorCategory: 'High net worth', investorCertifiedAt: day(-18), kyc: { status: 'verified', provider: 'manual', at: day(-17), note: 'Passport on video call' }, quiz: { passedAt: day(-17), attempts: [{ at: day(-17), score: 6, of: 6 }] }, offerRequestedAt: day(-17), offerConfirmedAt: day(-16) };
  const users: User[] = [
    base('admin', { role: 'irm', org: 'Dealflo', createdAt: day(-60) }),
    base('team', { role: 'irm', org: 'Dealflo', createdAt: day(-40) }),
    base('investor', { ...onboardedInvestor, org: 'Angel investor', sectors: ['Climate', 'Consumer', 'Health'], stages: ['Seed'], reliefPref: 'Any', ticketMax: 25000, irmId: id.admin, partnerId: id.accountant, sharePartner: true, source: 'Partner: Adeyemi & Co', createdAt: day(-25) }),
    base('newinvestor', { org: '', emailVerifiedAt: undefined, createdAt: day(-3), source: 'linkedin', lastLoginAt: day(-3) }),
    base('founder', { role: 'founder', org: 'Tidewell Energy', createdAt: day(-30) }),
    base('dealmaker', { role: 'dealmaker', org: 'Reid Ventures', createdAt: day(-28) }),
    base('accountant', { role: 'partner', org: 'Adeyemi & Co', partnerType: 'Accountant', partnerSlug: 'adeyemi-and-co', createdAt: day(-35) }),
    base('rnd', { role: 'partner', org: 'Price R&D Advisory', partnerType: 'R&D and grants', partnerSlug: 'price-rnd-advisory', createdAt: day(-33) }),
    base('advisor', { role: 'advisor', org: 'Independent CFO', createdAt: day(-22) }),
    base('student', { role: 'student', org: 'University of Leeds', createdAt: day(-12) }),
  ];
  // A few more investors, so the numbers and funnel look like a real week.
  const more = [['Aisha Rahman', -9, true], ['Ben Carter', -7, true], ['Chloe Wright', -6, false], ['Dev Patel', -4, false], ['Ella Fraser', -2, false], ['Finn Doyle', -1, false]] as const;
  for (const [name, ago, set] of more) users.push({ id: randomUUID(), email: name.toLowerCase().replace(/\s/g, '.') + '@example.com', name, role: 'investor', org: '', passwordHash: hash, createdAt: day(ago), emailVerifiedAt: set ? day(ago) : undefined, source: ['linkedin', 'Referral', 'newsletter', 'Partner: Adeyemi & Co'][Math.abs(ago) % 4], ...(set ? onboardedInvestor : { investorCertifiedAt: day(ago) }) });
  for (const u of users) { await d.put('users', u); await d.put('emails', { id: u.email, userId: u.id }); }

  const deal = (x: Partial<Deal> & Pick<Deal, 'company' | 'tagline' | 'sector'>): Deal => ({ id: randomUUID(), founderId: id.founder!, stage: 'Seed', location: 'London', relief: 'SEIS/EIS', round: 600000, valuation: 4000000, minTicket: 5000, minClose: 300000, instrument: 'Ordinary shares', closes: date(30), teaser: '', highlights: [], risks: [], status: 'live', preCommitted: 0, createdAt: day(-20), aa: 'Approved', readiness: { Team: 5, Market: 4, Product: 4, Traction: 4, Financials: 4, Legal: 5, 'Round terms': 4, 'Data room': 4 }, ...x });
  const facts = (x: Partial<DealFacts>): DealFacts => ({ metrics: [], revenue: [], revenueKind: 'Revenue', useOfFunds: [], milestones: [], team: [], source: 'deck', updatedAt: day(-6), checkedBy: id.admin, checkedAt: day(-5), ...x });
  const deals = [
    deal({ facts: facts({ deckName: 'Tidewell Seed deck.pdf', useAccounts: true,
      brief: { ai: true, summary: 'Tidewell makes heat batteries that let small factories store cheap overnight electricity as heat and use it through the working day. The company says its eight paying pilots cut energy bills by about a third.',
        problem: 'Small factories pay peak prices for the heat their processes need, and gas boilers are being phased out.', solution: 'A shipping-container-sized battery charges on off-peak power and releases steam or hot air on demand.',
        whyNow: 'Wholesale prices now swing widely between night and day, and grants cover part of the cost of switching away from gas.', model: 'Sells each unit with a 10-year service contract; customers repay it from their energy savings.' },
      metrics: [{ label: 'Contracted revenue', value: '£410k', note: 'Nov 2026' }, { label: 'Paid pilots', value: '8' }, { label: 'Cut in energy bills', value: '31%', note: 'average across pilots' }, { label: 'Gross margin', value: '42%' }],
      revenue: [{ period: '2024', amount: 38000 }, { period: '2025', amount: 162000 }, { period: '2026', amount: 410000 }, { period: '2027F', amount: 1300000 }],
      useOfFunds: [{ label: 'Engineering hires', pct: 40 }, { label: 'Manufacturing', pct: 30 }, { label: 'Sales', pct: 20 }, { label: 'Certification', pct: 10 }],
      market: { tam: 4_200_000_000, sam: 650_000_000, som: 32_000_000, note: 'Process heat for UK small and mid-sized factories' },
      milestones: [{ when: 'Q2 2024', text: 'First prototype running at a bakery', done: true }, { when: 'Q1 2025', text: 'Innovate UK grant', done: true }, { when: 'Q3 2026', text: '8 paid pilots live', done: true }, { when: 'Q2 2027', text: 'First 1 MWh production unit', done: false }, { when: 'Q4 2027', text: '25 sites contracted', done: false }],
      team: [{ name: 'Leah Morgan', role: 'CEO', background: '9 years in gas turbines at Rolls-Royce' }, { name: 'Raj Mehta', role: 'CTO', background: 'Thermal storage PhD, Imperial College' }, { name: 'Nina Kowalski', role: 'Head of Sales', background: 'Built the SME team at Octopus Energy' }] }),
      company: 'Tidewell Energy', tagline: 'Heat batteries that let small factories run on off-peak power', sector: 'Climate', teaser: 'Tidewell stores cheap overnight electricity as heat and releases it through the working day. Eight pilot sites cut energy bills by about a third.', highlights: ['8 paid pilots across the Midlands', '£410k contracted revenue', 'Innovate UK grant secured', 'Founding team from Rolls-Royce and Octopus'], risks: ['Hardware takes longer and costs more to scale than software', 'Depends on energy price spreads staying wide'], preCommitted: 150000, lead: 'Northern Angels', leadAmount: 100000, featured: true }),
    deal({ facts: facts({ deckName: 'Quillmark pre-seed.pdf', checkedAt: undefined, checkedBy: undefined, revenueKind: 'Monthly recurring revenue',
      brief: { ai: true, summary: 'Quillmark reviews commercial contracts for small law firms, flagging risky clauses and missing terms, and charges per matter.', problem: 'Small firms can’t justify enterprise contract software, so juniors check contracts line by line.', model: 'A monthly subscription plus a fee per contract reviewed.' },
      metrics: [{ label: 'Paying firms', value: '41' }, { label: 'Monthly recurring revenue', value: '£9k' }, { label: 'Monthly churn', value: '4%' }],
      revenue: [{ period: 'Jun', amount: 2100 }, { period: 'Jul', amount: 3000 }, { period: 'Aug', amount: 4200 }, { period: 'Sep', amount: 5600 }, { period: 'Oct', amount: 7400 }, { period: 'Nov', amount: 9000 }],
      useOfFunds: [{ label: 'Product', pct: 55 }, { label: 'Marketing', pct: 30 }, { label: 'Legal and admin', pct: 15 }],
      team: [{ name: 'Tom Hale', role: 'Founder', background: 'Former commercial solicitor' }, { name: 'Ana Ruiz', role: 'Engineering', background: 'Ex-Monzo' }] }),
      company: 'Quillmark', tagline: 'Contract review for small law firms, priced per matter', sector: 'B2B software', stage: 'Pre-seed', relief: 'SEIS', round: 250000, valuation: 2000000, minTicket: 2500, minClose: 150000, closes: date(18), teaser: 'Quillmark flags risky clauses and missing terms in commercial contracts. 41 firms pay monthly after a free trial.', highlights: ['41 paying firms', '£9k monthly recurring revenue', '4% monthly churn'], risks: ['Crowded market with well-funded competitors'], preCommitted: 40000 }),
    deal({ facts: facts({ source: 'founder', deckName: undefined,
      metrics: [{ label: 'Nurseries supplied', value: '160' }, { label: 'Revenue last year', value: '£1.4m' }, { label: 'Gross margin', value: '38%' }],
      revenue: [{ period: '2023', amount: 520000 }, { period: '2024', amount: 910000 }, { period: '2025', amount: 1400000 }],
      useOfFunds: [{ label: 'Second kitchen', pct: 50 }, { label: 'Delivery vans', pct: 25 }, { label: 'Sales', pct: 25 }] }),
      company: 'Orchard & Oak Foods', tagline: 'Chilled ready meals for nurseries and schools', sector: 'Consumer', relief: 'EIS', round: 900000, valuation: 6500000, minTicket: 10000, minClose: 500000, closes: date(45), teaser: 'Orchard & Oak supplies nutritionist-designed meals to 160 nurseries, delivered chilled twice a week.', highlights: ['160 nurseries supplied', '£1.4m revenue last year', 'Gross margin 38%'], risks: ['Food safety and supply chain risk', 'Thin margins in food manufacturing'], preCommitted: 300000 }),
    deal({ company: 'Pellucid Health', tagline: 'At-home eye tests for diabetic patients', sector: 'Health', status: 'review', teaser: 'Pellucid’s phone attachment lets patients check for diabetic eye disease between clinic visits.', highlights: ['NHS pilot with two trusts'], risks: ['Needs medical device approval'] }),
  ];
  const extra = (company: string, sector: string, stage: string, relief: Deal['relief'], tagline: string, metrics: [string, string][], round: number, closes: number, risk: string, more: Partial<Deal> = {}) => deal({
    company, sector, stage, relief, tagline, teaser: `${tagline}.`, round, valuation: round * 6, minClose: Math.round(round / 2), closes: date(closes), createdAt: day(-closes % 40), preCommitted: Math.round(round * (0.15 + (closes % 5) / 10)),
    highlights: metrics.map(([l, v]) => `${v} ${l.toLowerCase()}`), risks: [risk], facts: facts({ metrics: metrics.map(([label, value]) => ({ label, value })) }), founderId: other.id, ...more });
  const other: User = { id: randomUUID(), email: 'nadia.frost@example.com', name: 'Nadia Frost', role: 'founder', org: 'Various', passwordHash: hash, createdAt: day(-30), emailVerifiedAt: day(-30) };
  await d.put('users', other); await d.put('emails', { id: other.email, userId: other.id });
  deals.push(
    extra('Loamworks', 'Climate', 'Seed', 'SEIS/EIS', 'Soil testing that tells farmers how much fertiliser to skip', [['Farms using it', '210'], ['Cut in fertiliser', '24%']], 700000, 26, 'Farm budgets fall when crop prices do'),
    extra('Marrowfield Health', 'Health', 'Seed', 'EIS', 'Home blood tests for people on long-term medication', [['Tests a month', '3,100'], ['GP practices', '38']], 1200000, 52, 'Relies on practices renewing each year'),
    extra('Tallybrook', 'Fintech', 'Series A', 'EIS', 'Pays builders’ invoices the day they are approved', [['Invoices paid', '£14m'], ['Default rate', '0.6%']], 2500000, 39, 'Needs lending capital to grow'),
    extra('Cobble & Rye', 'Consumer', 'Seed', 'SEIS/EIS', 'Fresh sourdough baked to order in village shops', [['Shops', '64'], ['Weekly loaves', '9,200']], 450000, 12, 'Ingredient prices move quickly'),
    extra('Norwick Labs', 'Deep tech', 'Pre-seed', 'SEIS', 'Cheaper sensors for finding cracks in bridges', [['Paid trials', '3'], ['Cost against rivals', '-70%']], 250000, 21, 'Public bodies buy slowly'),
    extra('Harbour Row', 'Property', 'Growth', 'None', 'Fourteen homes on a former boatyard, planning granted', [['Homes', '14'], ['Reserved', '5']], 3000000, 60, 'Build costs and sale prices can both move against you', { minTicket: 25000 }),
  );
  // Sample decks are built from each company's own figures. Sample videos have nothing behind them, and say so.
  const slides = (x: Deal, ask: string): PitchSlide[] => {
    const f = x.facts!, b = f.brief, out: PitchSlide[] = [{ title: x.company, text: x.tagline }];
    if (b?.problem) out.push({ title: 'The problem', text: b.problem });
    if (b?.solution) out.push({ title: 'What we do', text: b.solution });
    if (b?.model) out.push({ title: 'How we make money', text: b.model });
    if (f.metrics.length) out.push({ title: 'Where we are', points: f.metrics.map((m) => [m.label, m.value]) });
    if (f.revenue.length) out.push({ title: f.revenueKind, points: f.revenue.map((r) => [r.period.replace(/F$/, ' forecast'), money(r.amount)]) });
    if (f.team.length) out.push({ title: 'The team', points: f.team.map((t) => [t.role, t.name]) });
    out.push({ title: `Raising ${money(x.round)}`, text: ask, points: f.useOfFunds.map((u) => [u.label, `${u.pct}%`]) });
    return out;
  };
  const deck = (x: Deal, ask: string, nda = false): Pitch => ({ id: 'deck', kind: 'deck', title: 'Pitch deck', nda, slides: slides(x, ask) });
  const film = (key: string, title: string): Pitch => ({ id: key, kind: 'video', title });
  const pitch = (company: string, make: (x: Deal) => Pitch[]) => { const x = deals.find((y) => y.company === company)!; x.pitches = make(x); };
  pitch('Tidewell Energy', (x) => [deck(x, 'To build the first 1 MWh unit and reach 25 contracted sites.'), film('founder', 'Founder pitch'), film('demo', 'Site visit')]);
  pitch('Quillmark', (x) => [deck(x, 'To add new contract types and reach more firms.'), film('demo', 'Product demo')]);
  pitch('Orchard & Oak Foods', (x) => [deck(x, 'To open a second kitchen.')]);
  pitch('Loamworks', () => [film('founder', 'Founder pitch')]);
  pitch('Marrowfield Health', (x) => [film('founder', 'Founder pitch'), deck(x, 'To reach more GP practices.', true)]);
  for (const x of deals) await d.put('deals', x);
  const [tide, quill, orchard] = deals as [Deal, Deal, Deal, Deal];

  const commit = (dealId: string, userId: string, type: 'soft' | 'hard', amount: number, ago: number) => d.put('commits', { id: `${dealId}_${userId}`, dealId, userId, type, amount, createdAt: day(ago) });
  const investors = users.filter((u) => u.role === 'investor' && u.offerConfirmedAt);
  // Same ids the app uses: <deal>_<investor>.
  for (const u of investors) await d.put('ndas', { id: `${tide.id}_${u.id}`, dealId: tide.id, userId: u.id, createdAt: day(-10) });
  await d.put('ndas', { id: `${orchard.id}_${id.investor}`, dealId: orchard.id, userId: id.investor!, createdAt: day(-8) });
  await commit(tide.id, id.investor!, 'hard', 20000, -9); await commit(orchard.id, id.investor!, 'soft', 15000, -5);
  await commit(tide.id, investors[1]!.id, 'hard', 10000, -6); await commit(quill.id, investors[2]!.id, 'soft', 5000, -2);

  for (const [n, ago] of [['Quillmark', -1], ['Marrowfield Health', -3]] as const) { const x = deals.find((y) => y.company === n)!; await d.put('views', { id: `${x.id}_${id.investor}`, dealId: x.id, userId: id.investor!, count: 2, first: day(ago - 2), last: day(ago), docs: [] }); }
  const months = [21, 24, 26, 25, 29, 31, 30, 33, 36, 35, 39, 42];
  for (let i = 0; i < 12; i++) { const m = new Date(); m.setUTCDate(1); m.setUTCMonth(m.getUTCMonth() - 12 + i); const k = m.toISOString().slice(0, 7);
    await d.put('records', { id: `fin_${id.founder}_${k}`, module: 'financials', userId: id.founder!, data: { month: k + '-01', revenue: months[i]! * 1000, costs: 58000 + i * 1500, customers: 3 + Math.floor(i / 2), note: 'From Xero' }, createdAt: day(-5), updatedAt: day(-5) }); }
  await d.put('syndicates', { id: randomUUID(), leadId: id.dealmaker!, name: 'Climate Operators', thesis: 'Hardware and industrial climate companies with paying customers before they raise.', carry: 10, minTicket: 5000, status: 'Approved', members: [id.investor!], applicants: [investors[1]!.id], picks: { [tide.id]: 'Real pilots, real bills cut. The best industrial heat team I’ve met this year.', [deals.find((x) => x.company === 'Loamworks')!.id]: 'Farmers renew because it saves them money in the first season. That is rare in this sector.' }, createdAt: day(-15) });
  await d.put('events', { id: randomUUID(), title: 'Tax-year-end pitch night', starts: date(21) + 'T18:30', place: 'Shoreditch, London', online: '', capacity: 60, about: 'Three SEIS/EIS companies pitch before 5 April. Drinks after.', dealIds: [tide.id, quill.id], guests: [], createdBy: id.admin!, createdAt: day(-5) });
  await d.put('partnerFees', { id: randomUUID(), partnerId: id.accountant!, text: 'Introduction: Hannah Brooks', amount: 400, status: 'Due', createdAt: day(-4) });
  await d.put('rnd', { id: `rnd_${id.founder}`, founderId: id.founder!, company: 'Tidewell Energy', periodEnd: '2026-03-31', firstClaim: true, spend: 180000, total: 420000, lossMaking: true, estimate: Math.round(180000 * 1.86 * 0.145), scheme: 'ERIS', grant: { name: 'Innovate UK Smart', amount: 250000, matchNeeded: 85000 }, wantsHelp: true, share: true, status: 'Open', createdAt: day(-6), updatedAt: day(-6) });

  const now = nowIso();
  await d.put('tickets', { id: randomUUID(), userId: id.investor!, subject: 'Climate deals before April', topic: 'Find me deals', body: 'I’d like to put about £30k into two or three climate companies before the end of the tax year. EIS preferred.', status: 'Waiting on member', priority: 'Normal', due: day(1), assignee: id.admin, notes: [{ by: id.admin!, text: 'Good fit for Tidewell and the March pipeline.', at: day(-1) }], thread: [{ by: id.admin!, text: 'Tidewell Energy is live now and fits well. Two more climate rounds open in February; I’ll send them as soon as they do.', at: day(-1), team: true }], createdAt: day(-2), updatedAt: day(-1) });
  await d.put('tickets', { id: randomUUID(), userId: id.founder!, subject: 'Intro to a heat-pump distributor', topic: 'Introduce me to someone', body: 'Do you know anyone at a national heat-pump distributor? We want a channel partner for 2027.', status: 'New', priority: 'Normal', due: day(1), assignee: id.team, notes: [], thread: [], createdAt: now, updatedAt: now });
  await d.put('tickets', { id: randomUUID(), userId: users.find((u) => u.name === 'Dev Patel')!.id, subject: 'My ID check link didn’t work', topic: 'Something is broken', body: 'The link to book my ID call goes to a blank page.', status: 'New', priority: 'High', due: day(-0.1), notes: [], thread: [], createdAt: day(-1.2), updatedAt: day(-1.2) });

  // Two weeks of visits, so Growth has something to show.
  const pages = ['/', '/seis', '/signup', '/login', '/for/advisors', '/deals'], srcs = ['Direct', 'linkedin.com', 'google.com', 'newsletter', 'seedlegals.com'];
  for (let i = 13; i >= 0; i--) {
    const v = 60 + ((i * 37) % 50) + (i < 4 ? 40 : 0), row = { id: date(-i), views: v, pages: {} as Record<string, number>, sources: {} as Record<string, number> };
    pages.forEach((p, j) => (row.pages[p] = Math.round(v / (j + 2))));
    srcs.forEach((s, j) => (row.sources[s] = Math.round(v / (j + 1.6))));
    await d.put('daystats', row);
  }
  for (const [by, action, detail] of [[id.admin, 'Team sign-in', 'demo'], [id.admin, 'Verified an ID', 'Hannah Brooks'], [id.team, 'Replied to a request', 'Climate deals before April']] as const) await d.put('audit', { id: randomUUID(), by: by!, action, detail, at: day(-1) });
}
