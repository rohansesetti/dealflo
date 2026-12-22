import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { dealStats } from '@/lib/domain';
import { money, pct } from '@/lib/format';
import { STATUS_LABEL, statusTone } from '@/components/DealCard';
import { DealForm } from '@/components/DealForm';
import { Back, Chip, Flash, Meter, PageHeader, Table } from '@/components/ui';
import { importDeals } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function MyDeals({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['founder', 'irm']);
  const sp = await searchParams;
  const [deals, commits, ndas] = await Promise.all([db().list('deals'), db().list('commits'), db().list('ndas')]);
  const mine = deals.filter((d) => me.role === 'irm' || d.founderId === me.id).sort((a, b) => ['review', 'live', 'closing', 'draft', 'closed'].indexOf(a.status) - ['review', 'live', 'closing', 'draft', 'closed'].indexOf(b.status));
  return (
    <>
      <PageHeader icon="folder" title={me.role === 'irm' ? 'All deals' : 'My deals'} sub={me.role === 'irm' ? 'Review, approve and manage every deal on Dealflo.' : 'Your rounds, data rooms and investor activity.'} />
      <Flash sp={sp} />
      <Table head={['Deal', 'Status', '#Raising', 'Progress', '#NDAs', '']} empty="No deals yet." rows={mine.map((d) => { const s = dealStats(d, commits); return [
        <span key="c"><b>{d.company}</b><br /><span className="note">{d.sector} · {d.stage}</span></span>, <Chip key="s" tone={statusTone(d.status)}>{STATUS_LABEL[d.status]}</Chip>, money(d.round),
        <div key="p" className="col" style={{ gap: 4, minWidth: 120 }}><Meter value={s.pct} /><span className="note">{pct(s.pct, 0)} · {money(s.hard)} committed</span></div>, ndas.filter((n) => n.dealId === d.id).length,
        <Link key="m" className="btn xs" href={`/my-deals/${d.id}`}>Manage</Link>]; })} />
      <details className="card"><summary style={{ cursor: 'pointer', fontWeight: 600 }}>{me.role === 'irm' ? 'List a new deal' : 'Create a deal'}</summary><div style={{ marginTop: 16 }}><DealForm role={me.role} back="/my-deals" /></div></details>
      {me.role === 'irm' && <details className="card"><summary style={{ cursor: 'pointer', fontWeight: 600 }}>Import deals from a file</summary><form action={importDeals} className="col" style={{ marginTop: 16 }}><Back to="/my-deals" /><p className="note" style={{ margin: 0 }}>Paste the contents of a deals JSON file: one deal or a list, with the same fields as the form above.</p><textarea className="in" name="json" required rows={8} aria-label="Deals JSON" style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13 }} /><button className="btn sm" style={{ alignSelf: 'flex-start' }}>Import</button></form></details>}
    </>
  );
}
