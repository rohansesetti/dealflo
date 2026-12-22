import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, SECTORS } from '@/lib/db';
import { DealCard } from '@/components/DealCard';
import { visibleTo } from '@/lib/domain';
import { Empty, PageHeader } from '@/components/ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Marketplace({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor', 'irm']);
  const sp = await searchParams;
  if (me.role === 'investor' && !me.investorCertifiedAt) return (<><PageHeader icon="compass" title="Marketplace" /><div className="card col"><b>Confirm your investor status to see deals.</b><p className="note" style={{ margin: 0 }}>UK rules only let us show early-stage investments to people who confirm they are high net worth, sophisticated or restricted investors.</p><Link className="btn g" href="/profile" style={{ alignSelf: 'flex-start' }}>Confirm my status</Link></div></>);
  const sector = typeof sp.sector === 'string' && (SECTORS as readonly string[]).includes(sp.sector) ? sp.sector : '';
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const [deals, commits] = await Promise.all([db().list('deals'), db().list('commits')]);
  const list = deals.filter((d) => ['live', 'closing'].includes(d.status) && visibleTo(d, me) && (!sector || d.sector === sector) && (!q || `${d.company} ${d.tagline} ${d.sector}`.toLowerCase().includes(q)))
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || (a.closes || '9').localeCompare(b.closes || '9'));
  return (
    <>
      <PageHeader icon="compass" title="Marketplace" sub="Every company here has been reviewed by the Dealflo team." />
      <form className="row" role="search"><input className="in" name="q" defaultValue={q} placeholder="Search deals" aria-label="Search deals" style={{ flex: '1 1 220px' }} />
        <select className="in" name="sector" defaultValue={sector} aria-label="Sector"><option value="">All sectors</option>{SECTORS.map((s) => <option key={s}>{s}</option>)}</select><button className="btn sm o">Filter</button></form>
      {list.length ? <div className="grid">{list.map((d) => <DealCard key={d.id} d={d} commits={commits} />)}</div> : <Empty>No live deals match.</Empty>}
    </>
  );
}
