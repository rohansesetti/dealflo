import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { dealStats, equityPct } from '@/lib/domain';
import { fmtDay, money, pct } from '@/lib/format';
import { DealCard } from '@/components/DealCard';
import { Back, Card, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { saveNote } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Saved({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor']);
  const sp = await searchParams;
  const [saved, deals, commits, notes, ndas] = await Promise.all([db().list('saved', { userId: me.id }), db().list('deals'), db().list('commits'), db().list('notes', { userId: me.id }), db().list('ndas', { userId: me.id })]);
  const list = saved.map((s) => deals.find((d) => d.id === s.dealId)).filter((d): d is NonNullable<typeof d> => !!d && ['live', 'closing', 'closed'].includes(d.status));
  const cmpIds = (typeof sp.compare === 'string' ? sp.compare.split(',') : []).filter((x) => list.some((d) => d.id === x)).slice(0, 3);
  const cmp = cmpIds.map((x) => list.find((d) => d.id === x)!);
  const href = (ids: string[]) => ids.length ? `/saved?compare=${ids.join(',')}` : '/saved';
  const rows: [string, (d: (typeof list)[number]) => string][] = [['Sector', (d) => d.sector], ['Stage', (d) => d.stage], ['Raising', (d) => money(d.round)], ['Valuation', (d) => d.valuation ? money(d.valuation) : '—'], ['Equity offered', (d) => d.valuation ? pct(equityPct(d)) : '—'], ['Minimum ticket', (d) => money(d.minTicket)], ['Tax relief', (d) => d.relief], ['Committed', (d) => pct(dealStats(d, commits).pct, 0)], ['Closes', (d) => d.closes ? fmtDay(d.closes) : '—'], ['Your NDA', (d) => ndas.some((n) => n.dealId === d.id) ? 'Signed' : 'Not yet']];
  return (
    <>
      <PageHeader icon="bookmark" title="Saved deals" sub="Keep private notes and compare deals side by side." />
      <Flash sp={sp} />
      {cmp.length >= 2 ? (
        <Card title={`Comparing ${cmp.length} deals`} aside={<Link className="btn xs o" href="/saved">Clear</Link>}>
          <div className="scroll"><table className="tbl"><thead><tr><th />{cmp.map((d) => <th key={d.id}><Link href={`/deals/${d.id}`}>{d.company}</Link></th>)}</tr></thead>
            <tbody>{rows.map(([k, f]) => <tr key={k}><th scope="row">{k}</th>{cmp.map((d) => <td key={d.id}>{f(d)}</td>)}</tr>)}</tbody></table></div>
        </Card>
      ) : list.length > 1 ? <p className="note">Choose “Compare” on two or three deals to see them side by side.</p> : null}
      {list.length ? <div className="grid">{list.map((d) => {
        const on = cmpIds.includes(d.id), note = notes.find((n) => n.ref === 'deal:' + d.id);
        return (<div key={d.id} className="col" style={{ gap: 8 }}><DealCard d={d} commits={commits} extra={on ? <Link className="btn xs" href={href(cmpIds.filter((x) => x !== d.id))}>✓ Comparing</Link> : cmpIds.length < 3 ? <Link className="btn xs o" href={href([...cmpIds, d.id])}>Compare</Link> : null} />
          <form action={saveNote} className="card col" style={{ padding: 12, gap: 6 }}><Back to="/saved" /><Hidden name="ref" value={'deal:' + d.id} /><textarea className="in" name="text" rows={2} maxLength={1000} defaultValue={note?.text ?? ''} placeholder="Private note: what you liked, what to ask…" aria-label={`Private note on ${d.company}`} /><button className="btn xs o" style={{ alignSelf: 'flex-start' }}>Save note</button></form></div>);
      })}</div> : <Empty>No saved deals. Use ☆ Save on any deal page.</Empty>}
    </>
  );
}
