import Link from 'next/link';
import { db } from '@/lib/db';
import { partnerBook, requirePartnerTool } from '@/lib/partners';
import { taxPack, taxYearOf } from '@/lib/taxpack';
import { cleanInput, taxYears, type PlanRow } from '@/lib/reliefPlan';
import { ago } from '@/lib/format';
import { Back, Card, Flash, Hidden, PageHeader } from '@/components/ui';
import { ReliefPlanner, type ClientOption } from '@/components/ReliefPlanner';
import { deletePlan } from './actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Calculator({ searchParams }: { searchParams: SP }) {
  const me = await requirePartnerTool('/partner/calculator', true);
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const ty = taxYears(today);
  const plans = (await db().list('records', { userId: me.id, module: 'relief-plan' })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const open = typeof sp.plan === 'string' ? plans.find((x) => x.id === sp.plan) : undefined;
  let initial = cleanInput({ marginal: 0.45, cgtRate: 0.24 });
  if (open) { try { initial = cleanInput(JSON.parse(String(open.data.json))); } catch { /* a damaged plan opens empty */ } }
  // Clients who share with this firm: their Dealflo SEIS/EIS commitments this year and last, ready to plan around.
  let clients: ClientOption[] = [];
  if (me.role === 'partner') {
    const [b, commits, deals] = await Promise.all([partnerBook(me.id), db().list('commits'), db().list('deals')]);
    clients = b.sharing.filter((c) => c.role === 'investor').map((c) => ({
      id: c.id, name: c.name,
      rows: ([[ty.thisYear, 'this'], [ty.lastYear, 'last']] as const).flatMap(([y, key]) => taxPack(c.id, commits, deals, y).rows.filter((x) => x.rate).map((x, i): PlanRow => ({ id: `${c.id.slice(0, 6)}${key}${i}`, company: x.company, scheme: x.scheme === 'SEIS' ? 'SEIS' : 'EIS', amount: x.amount, year: key }))),
    }));
  }
  return (
    <>
      <PageHeader icon="percent" title="Relief planner" sub={`Work out a client’s SEIS and EIS relief across ${ty.lastYear} and ${ty.thisYear}: carry back, the tax-bill limit, capital gains and the worst case. Then print or copy a plain-English summary for them.`} />
      <Flash sp={sp} />
      {plans.length > 0 && <Card title="Saved plans">
        <ul className="tdl">{plans.map((x) => <li key={x.id}><span className="grow"><Link href={`/partner/calculator?plan=${x.id}`}><b>{String(x.data.name)}</b></Link><span className="note">Saved {ago(x.updatedAt)}</span></span>
          <form action={deletePlan}><Back to="/partner/calculator" /><Hidden name="id" value={x.id} /><button className="btn xs o">Delete</button></form></li>)}</ul>
        {open && <Link className="btn xs o" href="/partner/calculator" style={{ alignSelf: 'flex-start' }}>Start a new plan</Link>}
      </Card>}
      <ReliefPlanner key={open?.id ?? 'new'} today={today} firm={me.org || me.name} initial={initial} planId={open?.id} planName={open ? String(open.data.name) : undefined} clients={clients} />
      <p className="note">Rules used: SEIS 50% relief on up to £200,000 a year; EIS 30% on up to £1m a year (£2m with knowledge-intensive companies); relief limited to the year’s income tax; carry back one year; SEIS reinvestment relief on half of a matched gain; capital gains tax at 18% or 24%. For tax year {taxYearOf(today + 'T12:00:00Z')}. Check the current rules before advising.</p>
    </>
  );
}
