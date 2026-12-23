import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, DEAL_STATUSES } from '@/lib/db';
import { dealStats, readyScore } from '@/lib/domain';
import { yearEnd } from '@/lib/tax';
import { daysTo, fmtDay, money, today } from '@/lib/format';
import { STATUS_LABEL } from '@/components/DealCard';
import { Card, Chip, Meter, PageHeader, Stats, Table } from '@/components/ui';

export default async function Pipeline() {
  await requireUser(['irm']);
  const [deals, commits] = await Promise.all([db().list('deals'), db().list('commits')]);
  const end = yearEnd(today());
  const relief = deals.filter((d) => d.relief !== 'None' && ['review', 'live', 'closing'].includes(d.status));
  const hard = commits.filter((c) => c.type === 'hard');
  return (
    <>
      <PageHeader icon="kanban" title="Pipeline" sub="Every deal by stage, the tax-year-end board and money still to close." />
      <Stats items={[['Days to 5 April', String(end.daysLeft), end.daysLeft < 45 ? 'bad' : 'gold'], ['SEIS/EIS deals open', String(relief.length)], ['Advance assurance approved', `${relief.filter((d) => d.aa === 'Approved').length} of ${relief.length}`], ['Committed, funds not in', money(hard.filter((c) => !c.funds).reduce((a, c) => a + c.amount, 0)), 'bad'], ['Certificates outstanding', String(hard.filter((c) => c.funds && !c.cert && deals.find((d) => d.id === c.dealId)?.relief !== 'None').length)]]} />
      <Card title="Deals by stage">
        <div className="kan">{DEAL_STATUSES.map((s) => <div key={s}><h3>{STATUS_LABEL[s]} · {deals.filter((d) => d.status === s).length}</h3>
          {deals.filter((d) => d.status === s).map((d) => { const st = dealStats(d, commits); return <Link key={d.id} href={`/my-deals/${d.id}`}><b>{d.company}</b><br /><span className="note">{money(d.round)} · {Math.round(st.pct)}%{readyScore(d) !== null ? ` · ${readyScore(d)}/40` : ''}{d.private ? ' · invite only' : ''}</span></Link>; })}</div>)}</div>
      </Card>
      <Card title={`Tax-year-end board · shares must be issued by ${fmtDay(end.day)}`} aside={<span className="note">SEIS/EIS deals in review or open</span>}>
        <Table head={['Deal', 'Relief', 'Advance assurance', 'Round closes', '#Committed', 'Progress', 'Risk']} empty="No SEIS/EIS deals in progress."
          rows={relief.sort((a, b) => (a.closes || '9').localeCompare(b.closes || '9')).map((d) => {
            const st = dealStats(d, commits), dt = daysTo(d.closes);
            const risk = d.aa !== 'Approved' && d.aa !== 'Not needed' ? 'Advance assurance not approved' : d.closes && d.closes > end.day ? 'Closes after 5 April' : st.pct < 50 && end.daysLeft < 60 ? 'Under half committed' : '';
            return [<Link key="d" href={`/my-deals/${d.id}`}><b>{d.company}</b></Link>, d.relief, <Chip key="a" tone={d.aa === 'Approved' ? 'ok' : d.aa === 'Applied' ? 'gold' : 'bad'}>{d.aa ?? 'Not started'}</Chip>,
              d.closes ? `${fmtDay(d.closes)}${dt !== null && dt >= 0 ? ` (${dt} d)` : ''}` : '—', money(st.hard), <Meter key="m" value={st.pct} gold />, risk ? <Chip key="r" tone="bad">{risk}</Chip> : <Chip key="r" tone="ok">On track</Chip>];
          })} />
      </Card>
    </>
  );
}
