import Link from 'next/link';
import { AA_STATUSES, READY_AREAS, type Deal, type PublicUser } from '@/lib/db';
import { READY_PASS, readyScore } from '@/lib/domain';
import { fmtDay, money } from '@/lib/format';
import { Back, Card, Chip, Hidden, Meter, Table } from './ui';
import { inviteToDeal, recordRound, setDealExtras, setReadiness } from '@/app/(platform)/actions';

/** The deal-management cards for readiness, tax status, visibility, invites, the memo and later rounds. */
export function DealExtras({ d, me, investors }: { d: Deal; me: PublicUser; investors: PublicUser[] }) {
  const here = `/my-deals/${d.id}`, team = me.role === 'irm', score = readyScore(d);
  const fixes = READY_AREAS.filter((a) => (d.readiness?.[a] ?? 0) < 4).sort((a, b) => (d.readiness?.[a] ?? 0) - (d.readiness?.[b] ?? 0));
  const invited = new Set(d.invited ?? []);
  return (
    <>
      <div className="split">
        <Card title="Investor Ready™" aside={score === null ? <Chip>Not scored yet</Chip> : score >= READY_PASS ? <Chip tone="gold">◆ Earned · {score}/40</Chip> : <Chip>{score}/40 · {READY_PASS} needed</Chip>}>
          {score !== null && <Meter value={(score / 40) * 100} gold />}
          {team ? (
            <form action={setReadiness} className="col" style={{ gap: 8 }}><Back to={here} /><Hidden name="dealId" value={d.id} />
              <div className="score">{READY_AREAS.map((a) => <label key={a} className="f">{a} (0–5)<input type="number" name={`s_${a}`} min={0} max={5} step={1} defaultValue={d.readiness?.[a] ?? 0} /><input name={`n_${a}`} maxLength={300} defaultValue={d.readinessNotes?.[a] ?? ''} placeholder="What to fix" aria-label={`${a}: what to fix`} /></label>)}</div>
              <span className="row"><button className="btn sm g">Save score and tell the founder</button></span></form>
          ) : score === null ? <p className="note" style={{ margin: 0 }}>The team scores your company across eight areas, five points each, when you submit for review. You&apos;ll get a fix list here.</p> : (
            <Table head={['Area', '#Score', 'What to fix']} rows={READY_AREAS.map((a) => [a, `${d.readiness?.[a] ?? 0}/5`, d.readinessNotes?.[a] ?? ((d.readiness?.[a] ?? 0) >= 4 ? 'Good' : '—')])} />
          )}
          {!team && score !== null && fixes.length > 0 && <p className="note" style={{ margin: 0 }}>Fix first: <b>{fixes.slice(0, 3).join(', ')}</b>.</p>}
        </Card>
        <Card title="Tax relief, video and visibility">
          <form action={setDealExtras} className="col" style={{ gap: 10 }}><Back to={here} /><Hidden name="dealId" value={d.id} />
            {d.relief !== 'None' && <label className="f">HMRC advance assurance<select name="aa" defaultValue={d.aa ?? 'Not started'}>{AA_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>{d.aaUpdatedAt && <span className="note">Updated {fmtDay(d.aaUpdatedAt)}</span>}</label>}
            <label className="f">Pitch video (YouTube, Vimeo or Loom)<input name="video" type="url" defaultValue={d.video ?? ''} placeholder="https://" /></label>
            {team && <>
              <label className="f">Lead investor<input name="lead" maxLength={120} defaultValue={d.lead ?? ''} placeholder="Name or fund" /></label>
              <label className="f">Lead investor&apos;s cheque (£)<input name="leadAmount" type="number" min={0} defaultValue={d.leadAmount ?? ''} /></label>
              <label className="check"><input type="checkbox" name="private" defaultChecked={d.private} /><span>Invite only: hide from the marketplace</span></label>
              <label className="check"><input type="checkbox" name="featured" defaultChecked={d.featured} /><span>Feature at the top of the marketplace</span></label>
            </>}
            <span className="row"><button className="btn sm g">Save</button><Link className="btn sm o" href={`/memo/${d.id}`}>Investment memo</Link></span>
          </form>
        </Card>
      </div>
      {team && (d.private || (d.rounds ?? []).length > 0 || d.status !== 'draft') && <div className="split">
        {d.private ? <Card title={`Invited investors · ${invited.size}`}>
          <form action={inviteToDeal} className="row"><Back to={here} /><Hidden name="dealId" value={d.id} />
            <select className="in" name="investorId" required aria-label="Investor" defaultValue="">{[<option key="" value="" disabled>Choose an investor</option>, ...investors.filter((i) => !invited.has(i.id)).map((i) => <option key={i.id} value={i.id}>{i.name}{i.org ? ` · ${i.org}` : ''}</option>)]}</select>
            <button className="btn sm g">Invite</button></form>
          <Table head={['Investor', '']} empty="Nobody invited yet." rows={investors.filter((i) => invited.has(i.id)).map((i) => [i.name, <form key="r" action={inviteToDeal}><Back to={here} /><Hidden name="dealId" value={d.id} /><Hidden name="investorId" value={i.id} /><Hidden name="remove" value="1" /><button className="btn xs o">Remove</button></form>])} />
        </Card> : <span />}
        <Card title="Later rounds" aside={<span className="note">Re-values investors&apos; holdings</span>}>
          <Table head={['Date', '#Valuation', 'Note']} empty="No later rounds yet." rows={(d.rounds ?? []).map((r) => [fmtDay(r.date), money(r.valuation), r.note])} />
          <form action={recordRound} className="row"><Back to={here} /><Hidden name="dealId" value={d.id} />
            <input className="in" type="date" name="date" aria-label="Date" /><input className="in" type="number" name="valuation" min={1} required placeholder="Post-money valuation (£)" aria-label="Post-money valuation" /><input className="in" name="note" maxLength={200} placeholder="e.g. Series A led by X" aria-label="Note" />
            <button className="btn sm o">Record round</button></form>
        </Card>
      </div>}
    </>
  );
}
