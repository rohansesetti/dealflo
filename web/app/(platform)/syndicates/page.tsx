import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { onboarded } from '@/lib/onboarding';
import { money } from '@/lib/format';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { createSyndicate, joinSyndicate, reviewSyndicate } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Syndicates({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor', 'dealmaker', 'irm']);
  const sp = await searchParams;
  const [all, users] = await Promise.all([db().list('syndicates'), db().list('users')]);
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? 'A lead';
  const list = me.role === 'irm' ? all : me.role === 'dealmaker' ? all.filter((s) => s.leadId === me.id) : all.filter((s) => s.status === 'Approved');
  const tone = (s: string) => (s === 'Approved' ? 'ok' : s === 'Pending' ? 'gold' : '') as 'ok' | 'gold' | '';
  return (
    <>
      <PageHeader icon="users" title={me.role === 'dealmaker' ? 'My syndicates' : 'Syndicates'} sub={me.role === 'investor' ? 'Groups led by experienced dealmakers. Join one to hear about the deals the lead is backing and why. You still decide on every deal yourself.' : me.role === 'dealmaker' ? 'Run your own syndicate: bring your investors, pick the Dealflo deals you back, and share in the carry.' : 'Syndicates run by dealmakers. Approve them before investors can join.'} />
      <Flash sp={sp} />
      {me.role === 'investor' && !onboarded(me) && <p className="note" style={{ margin: 0 }}>Finish <Link href="/onboarding">getting set up</Link> before you join a syndicate.</p>}
      {list.length ? <div className="grid">{list.map((s) => (
        <article key={s.id} className="card col">
          <div className="row between"><h2 className="s"><Link href={`/syndicates/${s.id}`}>{s.name}</Link></h2><Chip tone={tone(s.status)}>{s.status}</Chip></div>
          <p style={{ margin: 0 }}>{s.thesis}</p>
          <div className="kv">
            <div><span>Lead</span><b>{name(s.leadId)}</b></div>
            <div><span>Members</span><b>{s.members.length}</b></div>
            <div><span>Deals backed</span><b>{Object.keys(s.picks).length}</b></div>
            <div><span>Lead&apos;s share of carry</span><b>{s.carry}%</b></div>
            {s.minTicket > 0 && <div><span>Typical ticket</span><b>{money(s.minTicket)}+</b></div>}
          </div>
          {me.role === 'investor' && s.status === 'Approved' && (s.members.includes(me.id) ? <Chip tone="ok">You&apos;re a member</Chip> : s.applicants.includes(me.id) ? <Chip>Request sent</Chip> :
            <form action={joinSyndicate}><Back to="/syndicates" /><Hidden name="id" value={s.id} /><button className="btn sm">Ask to join</button></form>)}
          {me.role === 'irm' && <form action={reviewSyndicate} className="row" style={{ gap: 6 }}><Back to="/syndicates" /><Hidden name="id" value={s.id} />
            {(['Approved', 'Closed', 'Pending'] as const).filter((x) => x !== s.status).map((x) => <button key={x} name="status" value={x} className="btn xs o">{x === 'Approved' ? 'Approve' : x === 'Closed' ? 'Close' : 'Back to pending'}</button>)}</form>}
        </article>
      ))}</div> : <Empty>{me.role === 'dealmaker' ? 'You haven’t started a syndicate yet.' : 'No syndicates yet.'}</Empty>}
      {me.role === 'dealmaker' && (
        <Card title="Start a syndicate">
          <form action={createSyndicate} className="form"><Back to="/syndicates" />
            <label className="f">Name<input name="name" required maxLength={80} placeholder="e.g. Northern Climate Angels" /></label>
            <label className="f">Your share of the carry (%)<input name="carry" type="number" min={0} max={20} step={0.5} defaultValue={10} required /><span className="note" style={{ fontWeight: 400 }}>Agreed with the team before approval.</span></label>
            <label className="f">Typical ticket (£)<input name="minTicket" type="number" min={0} step={500} defaultValue={5000} /></label>
            <label className="f full">What you back, and why investors should follow you<textarea name="thesis" required maxLength={600} /></label>
            <div className="full"><button className="btn">Send for approval</button></div>
          </form>
        </Card>
      )}
    </>
  );
}
