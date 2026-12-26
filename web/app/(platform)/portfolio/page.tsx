import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { holdingValue, reliefRate } from '@/lib/domain';
import { nextStep } from '@/lib/closing';
import { ClosingTrack } from '@/components/ClosingTrack';
import { db } from '@/lib/db';
import { fmtDay, gbp, money, today } from '@/lib/format';
import { Back, Bars, Card, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { setMark } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Portfolio({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor']);
  const sp = await searchParams;
  const [commits, deals] = await Promise.all([db().list('commits', { userId: me.id, type: 'hard' }), db().list('deals')]);
  const val = (c: (typeof commits)[number]) => holdingValue(c, deals.find((d) => d.id === c.dealId)).value;
  const inv = commits.reduce((a, c) => a + c.amount, 0), now = commits.reduce((a, c) => a + val(c), 0);
  const by = (k: 'sector' | 'stage') => { const m = new Map<string, number>(); commits.forEach((c) => { const d = deals.find((x) => x.id === c.dealId); if (d) m.set(d[k], (m.get(d[k]) ?? 0) + val(c)); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  return (
    <>
      <PageHeader icon="pie" title="Portfolio" sub="What you hold, what it cost, and what you think it is worth now."><Link className="btn sm o" href="/relief">SEIS/EIS tracker</Link></PageHeader>
      <Flash sp={sp} />
      <Stats items={[['Invested', money(inv)], ['Current value', money(now), now >= inv ? 'ok' : 'bad'], ['Gain / loss', `${now - inv >= 0 ? '+' : '−'}${money(Math.abs(now - inv))}`, now >= inv ? 'ok' : 'bad'], ['Multiple', inv ? `${(now / inv).toFixed(2)}×` : '—'], ['Companies', String(commits.length)]]} />
      {commits.filter((c) => { const d = deals.find((x) => x.id === c.dealId); return d && nextStep(c, reliefRate(d) > 0); }).map((c) => { const d = deals.find((x) => x.id === c.dealId)!; return <Card key={c.id} title={`${d.company}: your ${gbp(c.amount)} investment`}><ClosingTrack c={c} relief={reliefRate(d) > 0} /></Card>; })}
      {commits.length > 0 && <div className="split"><Card title="By sector"><Bars rows={by('sector')} fmt={money} /></Card><Card title="By stage"><Bars rows={by('stage')} fmt={money} /></Card></div>}
      <Table head={['Company', '#Invested', '#Value', '#Multiple', 'Valued', 'Update value']} empty={<>No commitments yet. <Link href="/deals">Browse deals</Link></>} rows={commits.map((c) => {
        const d = deals.find((x) => x.id === c.dealId), v = val(c);
        return [<span key="c"><Link href={`/deals/${c.dealId}`}><b>{d?.company ?? 'Deal'}</b></Link><br /><span className="note">{d?.sector} · {d?.stage}</span></span>, gbp(c.amount), <b key="v">{gbp(v)}</b>, `${(v / (c.amount || 1)).toFixed(2)}×`,
          c.mark ? <span key="m">{fmtDay(c.mark.date)}{c.mark.note && <><br /><span className="note">{c.mark.note}</span></>}</span> : holdingValue(c, deals.find((d) => d.id === c.dealId)).source === 'round' ? <span key="m">Latest round<br /><span className="note">{fmtDay(deals.find((d) => d.id === c.dealId)?.rounds?.at(-1)?.date)}</span></span> : <span key="m" className="note">At cost</span>,
          <details key="f"><summary className="btn xs o">Update</summary><form action={setMark} className="col" style={{ gap: 6, marginTop: 8, minWidth: 220 }}><Back to="/portfolio" /><Hidden name="id" value={c.id} />
            <input className="in" name="value" type="number" min={0} required defaultValue={v} aria-label="Current value (£)" /><input className="in" name="date" type="date" defaultValue={today()} aria-label="As of" />
            <input className="in" name="note" maxLength={200} defaultValue={c.mark?.note ?? ''} placeholder="Basis, e.g. Series A price" aria-label="Basis" />
            <span className="row"><button className="btn xs g">Save</button>{c.mark && <button className="btn xs o" name="clear" value="1">Back to cost</button>}</span></form></details>];
      })} />
      <p className="note">Values are your own estimates, for example from the last round price or a company update. They are not a valuation from Dealflo.</p>
    </>
  );
}
