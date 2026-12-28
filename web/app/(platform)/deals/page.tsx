import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, SECTORS } from '@/lib/db';
import { DealCard } from '@/components/DealCard';
import { fitScore, visibleTo } from '@/lib/domain';
import { Shelf } from '@/components/Shelf';
import { ago } from '@/lib/format';
import { daysTo } from '@/lib/format';
import { Empty, PageHeader } from '@/components/ui';
import { onboarded, RISK_WARNING } from '@/lib/onboarding';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Marketplace({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor', 'irm']);
  const sp = await searchParams;
  if (me.role === 'investor' && !onboarded(me)) return (<><PageHeader icon="compass" title="Marketplace" /><div className="card col"><b>Finish getting set up to see deals.</b><p className="note" style={{ margin: 0 }}>UK rules ask us to confirm your investor status, check your identity, make sure you understand the risks and give you 24 hours to think before we show you investments.</p><Link className="btn g" href="/onboarding" style={{ alignSelf: 'flex-start' }}>Get set up</Link></div></>);
  const sector = typeof sp.sector === 'string' && (SECTORS as readonly string[]).includes(sp.sector) ? sp.sector : '';
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const f = typeof sp.f === 'string' && ['seis', 'eis', 'closing', 'new'].includes(sp.f) ? sp.f : '';
  const [deals, commits] = await Promise.all([db().list('deals'), db().list('commits')]);
  const open = deals.filter((d) => ['live', 'closing'].includes(d.status) && visibleTo(d, me) && (!sector || d.sector === sector) && (!q || `${d.company} ${d.tagline} ${d.sector}`.toLowerCase().includes(q)));
  const month = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const TABS: [string, string, (d: (typeof open)[number]) => boolean][] = [
    ['', 'All', () => true],
    ['seis', 'SEIS', (d) => d.relief === 'SEIS' || d.relief === 'SEIS/EIS'],
    ['eis', 'EIS', (d) => d.relief === 'EIS' || d.relief === 'SEIS/EIS'],
    ['closing', 'Closing soon', (d) => d.status === 'closing' || ((daysTo(d.closes) ?? 99) >= 0 && (daysTo(d.closes) ?? 99) <= 30)],
    ['new', 'New this month', (d) => d.createdAt >= month],
  ];
  const keep = TABS.find((t) => t[0] === f)![2];
  const list = open.filter(keep).sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || (a.closes || '9').localeCompare(b.closes || '9'));
  // With no filter on, deals are shown in rows. A row only appears when it has something to say.
  const browsing = !f && !q && !sector && me.role === 'investor' && list.length > 0;
  type Row = { title: string; sub?: string; items: { d: (typeof open)[number]; why?: string }[] };
  const rows: Row[] = [];
  if (browsing) {
    const [views, synds, ndas] = await Promise.all([db().list('views', { userId: me.id }), db().list('syndicates'), db().list('ndas', { userId: me.id })]);
    const byId = new Map(list.map((d) => [d.id, d])), backed = new Set(commits.filter((c) => c.userId === me.id).map((c) => c.dealId)), signed = new Set(ndas.map((n) => n.dealId));
    const seen = views.filter((v) => byId.has(v.dealId) && !backed.has(v.dealId)).sort((a, b) => b.last.localeCompare(a.last));
    if (seen.length) rows.push({ title: 'Carry on where you left off', items: seen.map((v) => ({ d: byId.get(v.dealId)!, why: `${signed.has(v.dealId) ? 'NDA signed, last' : 'Last'} opened ${ago(v.last)}` })) });
    const fits = list.filter((d) => !backed.has(d.id)).map((d) => ({ d, fit: fitScore(me, d) })).filter((x) => x.fit.why.length > 1).sort((a, b) => b.fit.score - a.fit.score).slice(0, 10);
    if (fits.length) rows.push({ title: 'Picked for you', sub: 'From the sectors, stages and ticket size in your profile.', items: fits.map(({ d, fit }) => ({ d, why: `Fits your ${fit.why.map((w) => (w === 'ticket fits' ? 'ticket size' : w)).join(', ')}` })) });
    const live = synds.filter((s) => s.status === 'Approved'), leads = new Map((await Promise.all(live.map((s) => db().get('users', s.leadId)))).filter((u) => !!u).map((u) => [u!.id, u!.name]));
    const picks = live.flatMap((s) => Object.entries(s.picks).filter(([id]) => byId.has(id)).map(([id, note]) => ({ d: byId.get(id)!, why: `“${note.length > 120 ? note.slice(0, 117) + '…' : note}” ${leads.get(s.leadId) ?? 'Lead'}, ${s.name}` })));
    if (picks.length) rows.push({ title: 'Backed by syndicate leads', sub: 'What the lead said when they chose it.', items: picks });
    const soon = list.filter(TABS[3]![2]);
    if (soon.length) rows.push({ title: 'Closing soon', items: soon.map((d) => ({ d })) });
    const fresh = list.filter((d) => d.createdAt >= month).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (fresh.length) rows.push({ title: 'New this month', items: fresh.map((d) => ({ d })) });
    for (const x of SECTORS) { const l = list.filter((d) => d.sector === x); if (l.length > 1) rows.push({ title: x, items: l.map((d) => ({ d })) }); }
  }
  // Few deals, or nothing to group by: one plain grid reads better than several near-empty rows.
  const shelves = list.length > 5 ? rows : [];
  const href = (k: string) => { const p = new URLSearchParams(); if (k) p.set('f', k); if (q) p.set('q', q); if (sector) p.set('sector', sector); const x = p.toString(); return x ? `/deals?${x}` : '/deals'; };
  return (
    <>
      <PageHeader icon="compass" title="Marketplace" sub="Every company here has been reviewed by the Dealflo team.">{me.role === 'investor' && <Link className="btn sm o" href="/calc/portfolio">How many companies to back?</Link>}</PageHeader>
      <p className="note" style={{ margin: 0 }}><b>{RISK_WARNING}</b> <Link href="/risk">Take 2 mins to learn more</Link></p>
      <nav className="tabs" aria-label="Filter deals">{TABS.map(([k, l, fn]) => <Link key={k} href={href(k)} aria-current={k === f ? 'page' : undefined}>{l}<span>{open.filter(fn).length}</span></Link>)}</nav>
      <form className="row" role="search">{f && <input type="hidden" name="f" value={f} />}<input className="in" name="q" defaultValue={q} placeholder="Search by company or sector" aria-label="Search deals" style={{ flex: '1 1 220px' }} />
        <select className="in" name="sector" defaultValue={sector} aria-label="Sector"><option value="">All sectors</option>{SECTORS.map((s) => <option key={s}>{s}</option>)}</select><button className="btn sm o">Filter</button></form>
      {shelves.map((r) => <Shelf key={r.title} title={r.title} sub={r.sub}>{r.items.map(({ d, why }) => <DealCard key={d.id} d={d} commits={commits} extra={why && <p className="why">{why}</p>} />)}</Shelf>)}
      {shelves.length > 0 && <h2 className="h2">All deals</h2>}
      {list.length ? <div className="grid">{list.map((d) => <DealCard key={d.id} d={d} commits={commits} />)}</div> : <Empty>No open deals match. Try another filter, or <Link href="/requests">tell us what you&apos;re looking for</Link>.</Empty>}
    </>
  );
}
