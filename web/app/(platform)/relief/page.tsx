import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { reliefRate } from '@/lib/domain';
import { heldFrom } from '@/lib/closing';
import { fmtDay, gbp, money, nowYear, taxYear } from '@/lib/format';
import { TaxCalculator } from '@/components/TaxCalculator';
import { Back, Card, Chip, Flash, Hidden, Meter, PageHeader, Table } from '@/components/ui';
import { toggleClaim } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const LIMIT = { SEIS: 200_000, EIS: 1_000_000 };
export default async function Relief({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor']);
  const sp = await searchParams;
  const [commits, deals] = await Promise.all([db().list('commits', { userId: me.id, type: 'hard' }), db().list('deals')]);
  const rows = commits.map((c) => ({ c, d: deals.find((x) => x.id === c.dealId) })).filter((x) => x.d && reliefRate(x.d));
  const scheme = (r: string) => (r === 'SEIS' ? 'SEIS' : 'EIS') as 'SEIS' | 'EIS';
  const years = new Map<string, { SEIS: number; EIS: number }>();
  rows.forEach(({ c, d }) => { const y = taxYear(heldFrom(c)), v = years.get(y) ?? { SEIS: 0, EIS: 0 }; v[scheme(d!.relief)] += c.amount; years.set(y, v); });
  const ty = nowYear();
  const used = (s: 'SEIS' | 'EIS') => rows.filter(({ c, d }) => scheme(d!.relief) === s && taxYear(heldFrom(c)) === ty).reduce((a, x) => a + x.c.amount, 0);
  return (
    <>
      <PageHeader icon="percent" title="SEIS/EIS tracker" sub="Estimated income tax relief by UK tax year. We use your share issue date, or the date you committed until the shares are issued." />
      <Flash sp={sp} />
      <Table head={['Tax year', '#SEIS invested', '#SEIS relief (50%)', '#EIS invested', '#EIS relief (30%)', '#Total relief']} empty="No SEIS or EIS investments yet."
        rows={[...years.entries()].sort().reverse().map(([y, v]) => [y, gbp(v.SEIS), gbp(v.SEIS * 0.5), gbp(v.EIS), gbp(v.EIS * 0.3), <b key="t">{gbp(v.SEIS * 0.5 + v.EIS * 0.3)}</b>])} />
      <div>
        <Card title="Allowance used this tax year">
          {(['SEIS', 'EIS'] as const).map((s) => <div key={s} className="col" style={{ gap: 6 }}><div className="row between"><b>{s} · {ty}</b><span className="note">{money(used(s))} of {money(LIMIT[s])}</span></div><Meter value={(used(s) / LIMIT[s]) * 100} /><span className="note">{money(Math.max(0, LIMIT[s] - used(s)))} left this tax year</span></div>)}
          <p className="note" style={{ margin: 0 }}>The EIS limit is £2m if anything above £1m goes into knowledge-intensive companies.</p>
        </Card>
      </div>
      <Card title="Tax calculator, with carry-back"><TaxCalculator variant="app" /></Card>
      <Card title="Claim checklist">
        <Table head={['Company', 'Scheme', '#Invested', 'Certificate', 'Relief claimed', '3-year hold']} empty="Nothing to claim yet." rows={rows.map(({ c, d }) => {
          const until = new Date(heldFrom(c) + 'T12:00:00Z'); until.setFullYear(until.getFullYear() + 3); const left = Math.ceil((until.getTime() - Date.now()) / 86_400_000);
          return [d!.company, d!.relief, gbp(c.amount), c.cert ? <Chip tone="ok">Received</Chip> : <Chip>Waiting</Chip>,
            <form key="f" action={toggleClaim}><Back to="/relief" /><Hidden name="id" value={c.id} /><button className={`btn xs ${c.claimed ? '' : 'o'}`} disabled={!c.cert}>{c.claimed ? '✓ Claimed' : 'Mark claimed'}</button></form>,
            !c.issued ? <Chip>Starts when shares are issued</Chip> : left > 0 ? <Chip>{left} days left · {fmtDay(until.toISOString())}</Chip> : <Chip tone="ok">Done</Chip>];
        })} />
      </Card>
      <p className="note">SEIS relief is 50% on up to £200,000 a tax year and EIS is 30%. Hold the shares for at least 3 years, and the company must stay qualifying. You can carry relief back one tax year. These are estimates, not tax advice: check current limits with your accountant.</p>
    </>
  );
}
