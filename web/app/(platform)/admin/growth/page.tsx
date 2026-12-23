import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { db, ROLE_LABEL } from '@/lib/db';
import { daysBack, investorFunnel } from '@/lib/stats';
import { Bars, Card, PageHeader, Stats, Table } from '@/components/ui';
import { AdminTabs, DayColumns, Funnel } from '../ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
const sum = (o: Record<string, number>, into: Map<string, number>) => { for (const [k, v] of Object.entries(o)) into.set(k, (into.get(k) ?? 0) + v); };
const top = (m: Map<string, number>, n = 10) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);

export default async function Growth({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const span = [7, 30, 90].includes(Number(sp.d)) ? Number(sp.d) : 30;
  const days = daysBack(span), since = days[0]!;
  const [stats, users] = await Promise.all([db().list('daystats'), db().list('users')]);
  const inSpan = stats.filter((s) => s.id >= since);
  const views = new Map(days.map((d) => [d, 0])), pages = new Map<string, number>(), sources = new Map<string, number>();
  for (const s of inSpan) { views.set(s.id, s.views); sum(s.pages, pages); sum(s.sources, sources); }
  const joined = users.filter((u) => u.createdAt >= since && u.role !== 'irm');
  const totalViews = [...views.values()].reduce((a, b) => a + b, 0);
  const bySource = new Map<string, number>(); for (const u of joined) bySource.set(u.source ?? 'Direct or unknown', (bySource.get(u.source ?? 'Direct or unknown') ?? 0) + 1);
  const byRole = new Map<string, number>(); for (const u of joined) byRole.set(ROLE_LABEL[u.role], (byRole.get(ROLE_LABEL[u.role]) ?? 0) + 1);
  const funnel = await investorFunnel(since);
  const firms = users.filter((u) => u.role === 'partner').map((f) => [f.org || f.name, users.filter((x) => x.partnerId === f.id).length, users.filter((x) => x.partnerId === f.id && x.createdAt >= since).length] as const).filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return (
    <>
      <PageHeader icon="trend" title="Growth" sub="Visits, sign-ups and how far new investors get. Visits are counted without cookies: we see pages and where people came from, never who they are." />
      <AdminTabs at="/admin/growth" />
      <nav className="row" aria-label="Period">{[7, 30, 90].map((d) => <Link key={d} className={`btn sm ${span === d ? '' : 'o'}`} href={`/admin/growth?d=${d}`} aria-current={span === d ? 'page' : undefined}>Last {d} days</Link>)}</nav>
      <Stats items={[['Page views', totalViews.toLocaleString('en-GB')], ['Sign-ups', String(joined.length)], ['Investors ready to invest', String(funnel.find((s) => s.label === 'Ready to invest')!.n)], ['Investors who committed', String(funnel.at(-1)!.n), 'gold']]} />
      <Card title="Page views per day"><DayColumns days={[...views]} label="Page views per day" fmt={(n) => n.toLocaleString('en-GB')} /></Card>
      <Card title="Investor funnel" aside={<span className="note">Investors who joined in the last {span} days</span>}>
        {funnel[0]!.n ? <Funnel steps={funnel} /> : <p className="note" style={{ margin: 0 }}>No investors joined in this period yet.</p>}
        <p className="note" style={{ margin: 0 }}>The biggest drop is where to act: a reminder email, a call from a relationship manager, or a simpler step.</p>
      </Card>
      <div className="split">
        <Card title="Where sign-ups came from"><Bars rows={top(bySource)} /><p className="note" style={{ margin: 0 }}>Add <code>?utm_source=name</code> to links you share (LinkedIn posts, emails, events) and they show up here.</p></Card>
        <Card title="Who signed up"><Bars rows={top(byRole)} /></Card>
      </div>
      <div className="split">
        <Card title="Most visited pages"><Table head={['Page', '#Views']} empty="No visits counted yet." rows={top(pages, 12).map(([p, n]) => [<code key="p">{p}</code>, n.toLocaleString('en-GB')])} /></Card>
        <Card title="Where visits came from"><Table head={['Source', '#Views']} empty="No visits counted yet." rows={top(sources, 12).map(([s, n]) => [s, n.toLocaleString('en-GB')])} /></Card>
      </div>
      <Card title="Partner firms bringing people in"><Table head={['Firm', '#Joined in total', `#Last ${span} days`]} empty="No one has joined through a partner firm yet." rows={firms.map(([n, a, b]) => [n, a, b])} /></Card>
    </>
  );
}
