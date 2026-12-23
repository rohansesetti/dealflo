import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { dealStats } from '@/lib/domain';
import { daysTo, fmtDay, money, pct } from '@/lib/format';
import { Chip, Meter, PageHeader, Table } from '@/components/ui';

export default async function Rooms() {
  const me = await requireUser(['investor']);
  const [ndas, deals, docs, views, questions, commits] = await Promise.all([db().list('ndas', { userId: me.id }), db().list('deals'), db().list('docs'), db().list('views', { userId: me.id }), db().list('questions', { userId: me.id }), db().list('commits')]);
  const rows = ndas.map((n) => ({ n, d: deals.find((x) => x.id === n.dealId) })).filter((x) => x.d).map(({ n, d }) => {
    const dd = docs.filter((x) => x.dealId === d!.id), seen = new Set(views.find((v) => v.dealId === d!.id)?.docs ?? []), read = dd.filter((x) => seen.has(x.id)).length;
    const q = questions.filter((x) => x.dealId === d!.id), s = dealStats(d!, commits), left = daysTo(d!.closes);
    return [<span key="c"><b>{d!.company}</b><br /><span className="note">{d!.sector}</span></span>, fmtDay(n.createdAt),
      <div key="r" className="col" style={{ gap: 4, minWidth: 110 }}><span>{read} of {dd.length}</span><Meter value={dd.length ? (read / dd.length) * 100 : 0} /></div>,
      q.length ? `${q.filter((x) => x.answer).length}/${q.length} answered` : '—', `${pct(s.pct, 0)} of ${money(s.round)}`,
      d!.closes ? <Chip tone={left != null && left >= 0 && left <= 7 ? 'gold' : ''}>{fmtDay(d!.closes)}</Chip> : '—', <Link key="o" className="btn xs" href={`/deals/${d!.id}#room`}>Open room</Link>];
  });
  return (<><PageHeader icon="lock" title="Deal rooms" sub="Rooms for deals where you signed the NDA, and how far you have got." /><Table head={['Deal', 'NDA signed', 'Documents read', 'Your questions', 'Round', 'Closes', '']} rows={rows} empty={<>You haven&apos;t signed any NDAs yet. <Link href="/deals">Browse deals</Link></>} /></>);
}
