import { requirePartnerTool } from '@/lib/partners';
import { db } from '@/lib/db';
import { RND_STATUSES } from '@/lib/db/types';
import { partnerBook } from '@/lib/partners';
import { claimBy, notifyBy } from '@/lib/rnd';
import { daysTo, fmtDay, gbp } from '@/lib/format';
import { Back, Chip, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { setRndStatus, takeRndCase } from '../../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const band = (n: number) => (n < 50_000 ? 'Under £50k' : n < 250_000 ? '£50k to £250k' : n < 1_000_000 ? '£250k to £1m' : 'Over £1m');

export default async function PartnerRnd({ searchParams }: { searchParams: SP }) {
  const me = await requirePartnerTool('/partner/rnd');
  const sp = await searchParams;
  const rndFirm = me.partnerType === 'R&D and grants';
  const all = await db().list('rnd');
  const open = rndFirm ? all.filter((c) => c.share && c.wantsHelp && !c.partnerId) : [];
  const mine = all.filter((c) => c.partnerId === me.id);
  const book = rndFirm ? [] : (await partnerBook(me.id)).rnd.filter((c) => c.partnerId !== me.id);
  const deadline = (periodEnd: string, first: boolean) => { const d = first ? notifyBy(periodEnd) : claimBy(periodEnd), n = daysTo(d) ?? 0; return <>{first ? 'Notify HMRC by ' : 'Claim by '}{fmtDay(d)} {n >= 0 && n < 60 ? <Chip tone="bad">{n} days</Chip> : null}</>; };
  return (
    <>
      <PageHeader icon="bulb" title={rndFirm ? 'R&D cases' : 'Founders and R&D'} sub={rndFirm ? 'Founders on Dealflo who asked for help with an R&D claim or a grant. Take a case to message the founder.' : 'Founders who joined through you and shared their R&D and grants position.'} />
      <Flash sp={sp} />
      {rndFirm && (
        <section className="col">
          <h2 className="s">Open requests ({open.length})</h2>
          {open.length ? <div className="scroll"><table className="tbl">
            <thead><tr><th>Company</th><th>R&amp;D spend</th><th>Scheme</th><th>Deadline</th><th>Grant</th><th></th></tr></thead>
            <tbody>{open.map((c) => <tr key={c.id}>
              <td data-label="Company"><b>{c.company}</b><div className="note">{c.lossMaking ? 'Loss-making' : 'Profitable'}, first claim: {c.firstClaim ? 'yes' : 'no'}</div></td>
              <td data-label="Spend">{band(c.spend)}</td><td data-label="Scheme">{c.scheme}</td><td data-label="Deadline">{deadline(c.periodEnd, c.firstClaim)}</td>
              <td data-label="Grant">{c.grant?.name ? <>{c.grant.name}{c.grant.matchNeeded ? <div className="note">needs {gbp(c.grant.matchNeeded)} match funding</div> : null}</> : <span className="note">None</span>}</td>
              <td><form action={takeRndCase}><Back to="/partner/rnd" /><Hidden name="id" value={c.id} /><button className="btn xs">Take this case</button></form></td>
            </tr>)}</tbody></table></div> : <Empty>No open requests right now.</Empty>}
        </section>
      )}
      <section className="col">
        <h2 className="s">{rndFirm ? `Your cases (${mine.length})` : `Shared with you (${book.length + mine.length})`}</h2>
        {[...mine, ...book].length ? <div className="scroll"><table className="tbl">
          <thead><tr><th>Company</th><th className="n">Estimate</th><th>Deadline</th><th>Status</th></tr></thead>
          <tbody>{[...mine, ...book].map((c) => <tr key={c.id}>
            <td data-label="Company"><b>{c.company}</b><div className="note">{c.scheme}, R&amp;D spend {gbp(c.spend)}</div></td>
            <td data-label="Estimate" className="n">{gbp(c.estimate)}</td>
            <td data-label="Deadline">{deadline(c.periodEnd, c.firstClaim)}</td>
            <td data-label="Status">{c.partnerId === me.id ? (
              <form action={setRndStatus} className="row" style={{ gap: 6 }}><Back to="/partner/rnd" /><Hidden name="id" value={c.id} />
                <select className="in" name="status" defaultValue={c.status} aria-label={`Status for ${c.company}`}>{RND_STATUSES.map((s) => <option key={s}>{s}</option>)}</select><button className="btn xs">Save</button></form>
            ) : <Chip>{c.status}</Chip>}</td>
          </tr>)}</tbody></table></div> : <Empty>Nothing yet.</Empty>}
      </section>
    </>
  );
}
