import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, SECTORS } from '@/lib/db';
import { DealCard } from '@/components/DealCard';
import { visibleTo } from '@/lib/domain';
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
  const href = (k: string) => { const p = new URLSearchParams(); if (k) p.set('f', k); if (q) p.set('q', q); if (sector) p.set('sector', sector); const x = p.toString(); return x ? `/deals?${x}` : '/deals'; };
  return (
    <>
      <PageHeader icon="compass" title="Marketplace" sub="Every company here has been reviewed by the Dealflo team.">{me.role === 'investor' && <Link className="btn sm o" href="/calc/portfolio">How many companies to back?</Link>}</PageHeader>
      <p className="note" style={{ margin: 0 }}><b>{RISK_WARNING}</b> <Link href="/risk">Take 2 mins to learn more</Link></p>
      <nav className="tabs" aria-label="Filter deals">{TABS.map(([k, l, fn]) => <Link key={k} href={href(k)} aria-current={k === f ? 'page' : undefined}>{l}<span>{open.filter(fn).length}</span></Link>)}</nav>
      <form className="row" role="search">{f && <input type="hidden" name="f" value={f} />}<input className="in" name="q" defaultValue={q} placeholder="Search by company or sector" aria-label="Search deals" style={{ flex: '1 1 220px' }} />
        <select className="in" name="sector" defaultValue={sector} aria-label="Sector"><option value="">All sectors</option>{SECTORS.map((s) => <option key={s}>{s}</option>)}</select><button className="btn sm o">Filter</button></form>
      {list.length ? <div className="grid">{list.map((d) => <DealCard key={d.id} d={d} commits={commits} />)}</div> : <Empty>No open deals match. Try another filter, or <Link href="/requests">tell us what you&apos;re looking for</Link>.</Empty>}
    </>
  );
}
