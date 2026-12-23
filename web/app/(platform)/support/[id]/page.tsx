import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db, PRIORITIES, TICKET_STATUSES } from '@/lib/db';
import { ago, gbp } from '@/lib/format';
import { usersById } from '@/lib/data';
import { conversation, overdue, ticketStatus, when } from '@/lib/tickets';
import { onboarded } from '@/lib/onboarding';
import { Back, Card, Chip, Flash, Hidden, PageHeader } from '@/components/ui';
import { closeMyRequest, noteRequest, replyRequest, updateRequest } from '../actions';

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Request({ params, searchParams }: P) {
  const me = await requireUser();
  const { id } = await params, sp = await searchParams;
  const t = /^[\w-]{1,80}$/.test(id) ? await db().get('tickets', id) : null;
  const team = me.role === 'irm';
  if (!t || (!team && t.userId !== me.id)) notFound();
  const users = await usersById();
  const member = users.get(t.userId);
  const nm = (i?: string) => (i ? users.get(i)?.name ?? 'Member' : '');
  const s = ticketStatus(t), back = `/support/${t.id}`;
  const msgs = conversation(t);
  // What the team needs to answer well: who they are and where they are with Dealflo.
  const ctx = team && member ? await (async () => {
    const [commits, ndas, mine] = await Promise.all([db().list('commits', { userId: member.id }), db().list('ndas', { userId: member.id }), db().list('tickets', { userId: member.id })]);
    return { committed: commits.filter((c) => c.type === 'hard').reduce((a, c) => a + c.amount, 0), ndas: ndas.length, others: mine.length - 1 };
  })() : null;
  const teamList = [...users.values()].filter((u) => u.role === 'irm' && !u.suspended);
  return (
    <>
      <p className="note" style={{ margin: 0 }}><Link href="/support">← All requests</Link></p>
      <PageHeader title={t.subject} sub={`${t.topic} · opened ${ago(t.createdAt)}${t.ref ? ` · error reference ${t.ref}` : ''}`}><Chip tone={s === 'Done' ? '' : s === 'New' ? 'gold' : 'ok'}>{!team && s === 'Waiting on member' ? 'Team replied' : s}</Chip></PageHeader>
      <Flash sp={sp} />
      <div className={team ? 'split' : ''}>
        <div className="col">
          <ol className="thread" aria-label="Conversation">{msgs.map((m, i) => (
            <li key={i} className={m.team ? 'from-team' : 'from-member'}>
              <span className="note"><b>{m.team ? `${nm(m.by) || 'Dealflo'} (Dealflo)` : m.by === me.id ? 'You' : nm(m.by)}</b> · {ago(m.at)}</span>
              <p>{m.text}</p>
            </li>))}
            {team && t.notes.map((n, i) => <li key={'n' + i} className="team-note"><span className="note"><b>Team note</b> · {nm(n.by)} · {ago(n.at)}</span><p>{n.text}</p></li>)}
          </ol>
          <Card title={team ? `Reply to ${member?.name.split(' ')[0] ?? 'the member'}` : s === 'Done' ? 'Reply to reopen' : 'Add a reply'}>
            <form action={replyRequest} className="col"><Back to={back} /><Hidden name="id" value={t.id} />
              <textarea className="in" name="text" required rows={4} maxLength={4000} aria-label="Reply" placeholder={team ? 'They get this by email too.' : ''} />
              <div className="row"><button className="btn sm">{team ? 'Send reply' : 'Send'}</button>
                {!team && s !== 'Done' && <span className="note">or</span>}</div>
            </form>
            {!team && s !== 'Done' && <form action={closeMyRequest} style={{ marginTop: 8 }}><Back to={back} /><Hidden name="id" value={t.id} /><button className="btn o sm">I’m sorted, mark as done</button></form>}
          </Card>
          {team && <Card title="Note for the team"><form action={noteRequest} className="row"><Back to={back} /><Hidden name="id" value={t.id} /><input className="in" name="text" required maxLength={1000} aria-label="Team note" placeholder="Only the team sees this" style={{ flex: 1 }} /><button className="btn sm o">Add note</button></form></Card>}
        </div>
        {team && <aside className="col">
          <Card title="Request">
            <form action={updateRequest} className="form" style={{ gridTemplateColumns: '1fr' }}><Back to={back} /><Hidden name="id" value={t.id} />
              <label className="f">Status<select name="status" defaultValue={s}>{TICKET_STATUSES.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="f">Priority<select name="priority" defaultValue={t.priority ?? 'Normal'}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="f">Looked after by<select name="assignee" defaultValue={t.assignee ?? ''}><option value="">Nobody yet</option>{teamList.map((x) => <option key={x.id} value={x.id}>{x.id === me.id ? `${x.name} (you)` : x.name}</option>)}</select></label>
              <button className="btn sm">Save</button>
            </form>
            {s !== 'Done' && s !== 'Waiting on member' && t.due && <p className={`note${overdue(t) ? ' late' : ''}`} style={{ margin: '10px 0 0' }}>{overdue(t) ? 'Past its reply-by time: ' : 'Reply by '}{when(t.due)}</p>}
          </Card>
          {member && ctx && <Card title="Member">
            <div className="kv">
              {([['Name', member.name], ['Email', member.email], ['Role', `${member.role}${member.org ? `, ${member.org}` : ''}`],
                ...(member.role === 'investor' ? [['Set up', onboarded(member) ? 'Ready to invest' : 'Not finished'], ['Committed', gbp(ctx.committed)], ['NDAs signed', String(ctx.ndas)]] : []),
                ...(member.irmId ? [['Manager', nm(member.irmId)]] : []), ['Joined', ago(member.createdAt)], ['Other requests', String(ctx.others)]] as [string, string][]).map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
            </div>
            <div className="row" style={{ marginTop: 10 }}><Link className="btn xs o" href={`/messages?with=${member.id}`}>Message</Link>{member.role === 'investor' && <Link className="btn xs o" href={`/matching`}>Find deals</Link>}</div>
          </Card>}
        </aside>}
      </div>
    </>
  );
}
