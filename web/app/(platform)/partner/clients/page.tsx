import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { partnerMay } from '@/lib/nav';
import { db } from '@/lib/db';
import { partnerBook } from '@/lib/partners';
import { taxPack, taxYearOf } from '@/lib/taxpack';
import { dealStats, isOpen } from '@/lib/domain';
import { fmtDay, gbp, money, today } from '@/lib/format';
import { Chip, Empty, PageHeader } from '@/components/ui';

export default async function PartnerClients() {
  const me = await requireUser(['partner']);
  // Each firm sees only its own kind of work: R&D only for R&D firms, the relief planner only for firms that advise investors.
  const rndCol = me.partnerType === 'R&D and grants', planner = partnerMay(me, '/partner/calculator');
  const b = await partnerBook(me.id);
  const [commits, deals] = await Promise.all([db().list('commits'), db().list('deals')]);
  const ty = taxYearOf(today());
  return (
    <>
      <PageHeader icon="users" title={me.partnerType === 'R&D and grants' ? 'Founders you referred' : 'Clients'} sub={`People who joined Dealflo through your page. You see details only for those who chose to share them with ${me.org || 'you'}.`} />
      {b.investors.length > 0 && (
        <section className="col">
          <h2 className="s">Investors</h2>
          <div className="scroll"><table className="tbl">
            <thead><tr><th>Client</th><th>Joined</th><th className="n">SEIS/EIS {ty}</th><th className="n">Relief</th><th>Certificates</th><th></th></tr></thead>
            <tbody>{b.investors.map((c) => {
              if (!c.sharePartner) return <tr key={c.id}><td data-label="Client"><b>{c.name}</b></td><td data-label="Joined">{fmtDay(c.createdAt)}</td><td colSpan={4} className="note">Not shared with you</td></tr>;
              const p = taxPack(c.id, commits, deals, ty);
              return (
                <tr key={c.id}>
                  <td data-label="Client"><b>{c.name}</b><div className="note">{c.email}</div></td>
                  <td data-label="Joined">{fmtDay(c.createdAt)}</td>
                  <td data-label="Invested" className="n">{gbp(p.seis.amount + p.eis.amount)}</td>
                  <td data-label="Relief" className="n">{gbp(p.seis.relief + p.eis.relief)}</td>
                  <td data-label="Certificates">{p.rows.length === 0 ? <span className="note">None due</span> : p.missingCerts ? <Chip tone="gold">{p.missingCerts} to come</Chip> : <Chip tone="ok">All in</Chip>}</td>
                  <td><span className="row" style={{ gap: 6 }}><a className="btn xs o" href={`/api/tax-pack?client=${c.id}&year=${encodeURIComponent(ty)}`}>Tax pack CSV</a>{planner && <Link className="btn xs o" href="/partner/calculator">Plan relief</Link>}</span></td>
                </tr>
              );
            })}</tbody>
          </table></div>
        </section>
      )}
      {b.founders.length > 0 && (
        <section className="col">
          <h2 className="s">Founders</h2>
          <div className="scroll"><table className="tbl">
            <thead><tr><th>Founder</th><th>Joined</th><th>Raise</th>{rndCol && <th>R&amp;D and grants</th>}</tr></thead>
            <tbody>{b.founders.map((c) => {
              if (!c.sharePartner) return <tr key={c.id}><td data-label="Founder"><b>{c.name}</b></td><td data-label="Joined">{fmtDay(c.createdAt)}</td><td colSpan={rndCol ? 2 : 1} className="note">Not shared with you</td></tr>;
              const d = deals.filter((x) => x.founderId === c.id).sort((a, z) => z.createdAt.localeCompare(a.createdAt))[0];
              const st = d ? dealStats(d, commits) : null;
              const r = b.rnd.find((x) => x.founderId === c.id);
              return (
                <tr key={c.id}>
                  <td data-label="Founder"><b>{c.name}</b><div className="note">{c.org}</div></td>
                  <td data-label="Joined">{fmtDay(c.createdAt)}</td>
                  <td data-label="Raise">{d && st ? <>{d.company}: {money(st.hard)} of {money(st.round)} <Chip tone={isOpen(d) ? 'ok' : ''}>{d.status}</Chip></> : <span className="note">No deal yet</span>}</td>
                  {rndCol && <td data-label="R&D">{r ? <>{r.scheme}, about {gbp(r.estimate)} <Chip>{r.status}</Chip></> : <span className="note">Not started</span>}</td>}
                </tr>
              );
            })}</tbody>
          </table></div>
        </section>
      )}
      {b.clients.length === 0 && <Empty>No one has joined through your page yet. <Link href="/partner/kit">Get your campaign kit</Link>.</Empty>}
    </>
  );
}
