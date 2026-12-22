import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ago, fmtDay, gbp, money } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Bars, Card, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { createIntro, requestPayout, updateIntro } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const STAGES = ['Submitted', 'Reviewing', 'Listed', 'Raising', 'Closed', 'Declined'] as const;
export default async function Intros({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['dealmaker', 'irm']);
  const sp = await searchParams;
  const team = me.role === 'irm';
  const list = (team ? await db().list('intros') : await db().list('intros', { userId: me.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const users = await usersById();
  const sum = (f: (i: (typeof list)[number]) => boolean) => money(list.filter(f).reduce((a, i) => a + (i.commission ?? 0), 0));
  return (
    <>
      <PageHeader icon="share" title={team ? 'Introductions' : 'Introductions & payouts'} sub={team ? 'Founders and investors introduced by dealmakers. Update their stage and approve commission.' : 'Your introductions from first contact to payout. Amounts are confirmed by the team under your dealmaker terms.'} />
      <Flash sp={sp} />
      <Stats items={[['Introductions', String(list.length)], ['In progress', String(list.filter((i) => ['Reviewing', 'Listed', 'Raising'].includes(i.status)).length)], ['Approved', sum((i) => !!i.commission)], ['Payout requested', sum((i) => !!i.payoutRequestedAt && !i.paid), 'gold'], ['Paid', sum((i) => !!i.paid), 'ok']]} />
      <Card title="Pipeline"><Bars rows={STAGES.map((s) => [s, list.filter((i) => i.status === s).length])} /></Card>
      {!team && (
        <Card title="Make an introduction"><form action={createIntro} className="form"><Back to="/intros" />
          <label className="f">Who<select name="kind"><option value="founder">A founder who is raising</option><option value="investor">An investor</option></select></label>
          <label className="f">Name<input name="name" required maxLength={120} /></label>
          <label className="f">Company<input name="company" maxLength={120} /></label>
          <label className="f">Email<input name="email" type="email" maxLength={254} /></label>
          <label className="f full">Why they fit<textarea name="note" rows={3} maxLength={2000} /></label>
          <button className="btn g full" style={{ justifySelf: 'start' }}>Send to the team</button></form></Card>
      )}
      <Table head={[...(team ? ['Dealmaker'] : []), 'Introduction', 'Stage', '#Closed round', '#Commission', team ? 'Update' : 'Payout']} empty="No introductions yet." rows={list.map((i) => [
        ...(team ? [users.get(i.userId)?.name ?? ''] : []),
        <span key="n"><b>{i.name}</b>{i.company && ` · ${i.company}`}<br /><span className="note">{i.kind === 'founder' ? 'Founder' : 'Investor'} · {ago(i.createdAt)}{team && i.email ? ` · ${i.email}` : ''}</span>{team && i.note && <><br /><span className="note">{i.note}</span></>}</span>,
        <Chip key="s" tone={i.status === 'Closed' ? 'ok' : i.status === 'Declined' ? 'bad' : ''}>{i.status}</Chip>, i.raised ? gbp(i.raised) : '—', i.commission ? gbp(i.commission) : '—',
        team ? <details key="u"><summary className="btn xs o">Update</summary><form action={updateIntro} className="col" style={{ gap: 6, marginTop: 8, minWidth: 200 }}><Back to="/intros" /><Hidden name="id" value={i.id} />
            <select className="in" name="status" defaultValue={i.status} aria-label="Stage">{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
            <input className="in" name="raised" type="number" min={0} defaultValue={i.raised ?? ''} placeholder="Round closed (£)" aria-label="Round closed (£)" />
            <input className="in" name="commission" type="number" min={0} defaultValue={i.commission ?? ''} placeholder="Commission (£)" aria-label="Commission (£)" />
            <label className="check"><input type="checkbox" name="paid" defaultChecked={i.paid} /><span>Paid</span></label><button className="btn xs g">Save</button></form>{i.payoutRequestedAt && !i.paid && <Chip tone="gold">Payout requested</Chip>}</details>
          : i.paid ? <Chip key="p" tone="ok">Paid</Chip> : i.payoutRequestedAt ? <Chip key="p" tone="gold">Requested {fmtDay(i.payoutRequestedAt)}</Chip> : i.commission ? <form key="p" action={requestPayout}><Back to="/intros" /><Hidden name="id" value={i.id} /><button className="btn xs g">Request payout</button></form> : '—'])} />
    </>
  );
}
