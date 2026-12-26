import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { packYears, taxPack, taxYearOf } from '@/lib/taxpack';
import { fmtDay, gbp, today } from '@/lib/format';
import { Card, Empty, PageHeader } from '@/components/ui';
import { PrintButton } from '@/components/PrintButton';

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function TaxPack({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor']);
  const sp = await searchParams;
  const [commits, deals] = await Promise.all([db().list('commits', { userId: me.id }), db().list('deals')]);
  const years = packYears(me.id, commits, today());
  const ty = typeof sp.year === 'string' && years.includes(sp.year) ? sp.year : taxYearOf(today());
  const p = taxPack(me.id, commits, deals, ty);
  const partner = me.partnerId ? await db().get('users', me.partnerId) : null;
  return (
    <>
      <PageHeader icon="file" title={`Tax pack ${ty}`} sub={`Your SEIS and EIS investments from ${fmtDay(p.from)} to ${fmtDay(p.to)}, set out for your accountant.`}>
        <PrintButton />
        <a className="btn sm o no-print" href={`/api/tax-pack?year=${encodeURIComponent(ty)}`}>Download CSV</a>
      </PageHeader>
      <nav className="tabs no-print" aria-label="Tax year">{years.map((y) => <Link key={y} href={`/tax-pack?year=${encodeURIComponent(y)}`} aria-current={y === ty ? 'page' : undefined}>{y}</Link>)}</nav>
      <dl className="terms">
        <div><dt>SEIS invested</dt><dd>{gbp(p.seis.amount)}<small>{gbp(p.seis.relief)} relief at 50%</small></dd></div>
        <div><dt>EIS invested</dt><dd>{gbp(p.eis.amount)}<small>{gbp(p.eis.relief)} relief at 30%</small></dd></div>
        <div><dt>Total income tax relief</dt><dd>{gbp(p.seis.relief + p.eis.relief)}<small>before any caps</small></dd></div>
        <div><dt>Certificates still to come</dt><dd>{p.missingCerts}<small>{p.missingCerts ? 'chase before you claim' : 'all received'}</small></dd></div>
      </dl>
      {p.rows.length ? (
        <div className="scroll"><table className="tbl">
          <thead><tr><th>Company</th><th>Scheme</th><th>Issued</th><th className="n">Amount</th><th className="n">Relief</th><th>Funds sent</th><th>SEIS3/EIS3</th><th>Claimed</th></tr></thead>
          <tbody>{p.rows.map((r, i) => <tr key={i}><td data-label="Company"><b>{r.company}</b></td><td data-label="Scheme">{r.scheme}</td><td data-label="Issued">{fmtDay(r.date)}</td><td data-label="Amount" className="n">{gbp(r.amount)}</td><td data-label="Relief" className="n">{gbp(r.relief)}</td><td data-label="Funds sent">{r.funds ? 'Yes' : 'Not yet'}</td><td data-label="Certificate">{r.cert ? 'Received' : 'Waiting'}</td><td data-label="Claimed">{r.claimed ? 'Yes' : 'No'}</td></tr>)}</tbody>
        </table></div>
      ) : <Empty>No SEIS or EIS commitments in {ty}.</Empty>}
      <Card title="Notes for your accountant">
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Relief is claimed on the self-assessment return using the SEIS3 or EIS3 certificate from each company, which shows the share issue date. Dates above are the share issue date once the team has recorded it, and the date of the commitment until then.</li>
          <li>SEIS and EIS relief can be carried back to the previous tax year, so investments in {ty} can reduce the {Number(ty.slice(0, 4)) - 1}/{ty.slice(2, 4)} bill.</li>
          <li>Relief is limited to the income tax due, and annual limits apply (£200,000 for SEIS, £1 million for EIS, £2 million if the extra is in knowledge-intensive companies).</li>
          <li>Shares must be held for at least three years to keep the relief. If a company fails, loss relief may be available on the amount at risk.</li>
          <li>Any capital gains deferred or reinvested into these shares are not tracked here; check them separately.</li>
        </ul>
        <p className="note" style={{ margin: 0 }}>Prepared by Dealflo for {me.name}. This is a record of your investments, not tax advice.</p>
      </Card>
      {partner && <p className="note no-print" style={{ margin: 0 }}>{me.sharePartner ? <>{partner.org || partner.name} can see this pack in their Dealflo portal. Change this on your <Link href="/profile">profile</Link>.</> : <>You joined through {partner.org || partner.name}. Let them see this pack from your <Link href="/profile">profile</Link>.</>}</p>}
    </>
  );
}
