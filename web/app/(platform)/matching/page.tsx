import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { fitScore, isOpen } from '@/lib/domain';
import { money } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader, Table } from '@/components/ui';
import { sendDeal, sendDealToAll, takeOnInvestor } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Matching({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['irm']);
  const sp = await searchParams;
  const min = [20, 40, 60, 80].includes(Number(sp.min)) ? Number(sp.min) : 40;
  const [deals, ndas, commits, touch, users] = await Promise.all([db().list('deals'), db().list('ndas'), db().list('commits'), db().list('touch'), usersById()]);
  const investors = [...users.values()].filter((u) => u.role === 'investor');
  const live = deals.filter(isOpen);
  const back = `/matching`;
  return (
    <>
      <PageHeader icon="shuffle" title="Matchmaking" sub="Every investor scored against each live deal on sector, stage, tax relief and ticket size." />
      <Flash sp={sp} />
      <form className="row"><label className="f">Show matches scoring at least<select name="min" defaultValue={String(min)}>{[[20, '20 (loose)'], [40, '40'], [60, '60'], [80, '80 (strong)']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label><button className="btn sm o" style={{ alignSelf: 'flex-end' }}>Apply</button></form>
      {live.length ? live.map((d) => {
        const m = investors.map((p) => ({ p, ...fitScore(p, d) })).filter((x) => x.score >= min).sort((a, b) => b.score - a.score);
        const status = (uid: string) => { const c = commits.find((x) => x.dealId === d.id && x.userId === uid); if (c) return c.type === 'hard' ? <Chip tone="ink">Committed {money(c.amount)}</Chip> : <Chip tone="blue">Soft {money(c.amount)}</Chip>; if (ndas.some((n) => n.dealId === d.id && n.userId === uid)) return <Chip>NDA signed</Chip>; if (touch.some((t) => t.dealId === d.id && t.investorId === uid)) return <Chip>Sent</Chip>; return <Chip tone="gold">Not contacted</Chip>; };
        const fresh = m.filter((x) => !commits.some((c) => c.dealId === d.id && c.userId === x.p.id) && !ndas.some((n) => n.dealId === d.id && n.userId === x.p.id) && !touch.some((t) => t.dealId === d.id && t.investorId === x.p.id));
        return (
          <Card key={d.id} title={d.company} aside={fresh.length ? <form action={sendDealToAll}><Back to={back} /><Hidden name="dealId" value={d.id} /><Hidden name="min" value={String(min)} /><button className="btn sm g">Send to {fresh.length} not yet contacted</button></form> : undefined}>
            <span className="note">{d.sector} · {d.stage} · {d.relief} · minimum ticket {money(d.minTicket)} · <Link href={`/deals/${d.id}`}>deal page</Link></span>
            <Table head={['Investor', '#Fit', 'Why', 'Status', '']} empty="No investors score this high. Lower the filter." rows={m.map((x) => [
              <span key="n"><b>{x.p.name}</b><br /><span className="note">{x.p.org}{x.p.irmId ? ` · ${users.get(x.p.irmId)?.name ?? ''}` : ''}</span></span>,
              <Chip key="s" tone={x.score >= 80 ? 'ok' : x.score >= 60 ? 'gold' : ''}>{x.score}</Chip>, x.why.length ? x.why.join(' · ') : <span key="w" className="note">Open thesis</span>, status(x.p.id),
              <details key="a"><summary className="btn xs o">Send with note</summary><form action={sendDeal} className="col" style={{ gap: 6, marginTop: 8, minWidth: 240 }}><Back to={back} /><Hidden name="dealId" value={d.id} /><Hidden name="investorId" value={x.p.id} />
                <textarea className="in" name="text" rows={3} required maxLength={2000} defaultValue={`Hi ${x.p.name.split(' ')[0]}, I think ${d.company} fits what you're looking for: ${d.tagline || d.sector}. Worth a look?`} aria-label="Your note" />
                <select className="in" name="days" aria-label="Follow up in"><option value="3">Follow up in 3 days</option><option value="7">In a week</option><option value="14">In two weeks</option></select>
                <span className="row"><button className="btn xs g">Send</button></span></form>
                {!x.p.irmId && <form action={takeOnInvestor} style={{ marginTop: 6 }}><Back to={back} /><Hidden name="investorId" value={x.p.id} /><button className="btn xs o">Add to my book</button></form>}</details>])} />
          </Card>);
      }) : <Empty>No live deals.</Empty>}
    </>
  );
}
