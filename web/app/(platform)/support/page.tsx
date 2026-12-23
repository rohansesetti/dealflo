import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ago } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader, Stats } from '@/components/ui';
import { createTicket, ticketAction } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const TOPICS = ['A deal', 'My account', 'Investing and tax relief', 'Payments and fees', 'Something is broken', 'Other'];
export default async function Support({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const team = me.role === 'irm';
  const all = (team ? await db().list('tickets') : await db().list('tickets', { userId: me.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const users = await usersById();
  const nm = (id?: string) => (id ? users.get(id)?.name ?? 'Member' : '');
  const f = ['Open', 'Mine', 'Closed', 'All'].includes(String(sp.f)) ? String(sp.f) : 'Open';
  const list = team ? all.filter((t) => (f === 'All' ? true : f === 'Closed' ? t.status === 'Closed' : t.status !== 'Closed') && (f !== 'Mine' || t.assignee === me.id)) : all;
  const age = (at: string) => Math.floor((Date.now() - new Date(at).getTime()) / 86_400_000);
  const open = all.filter((t) => t.status !== 'Closed');
  const act = (t: (typeof all)[number], what: string, label: string, cls = 'btn xs o') => <form action={ticketAction}><Back to="/support" /><Hidden name="id" value={t.id} /><Hidden name="do" value={what} /><button className={cls}>{label}</button></form>;
  return (
    <>
      <PageHeader icon="help" title="Support" sub={team ? 'Member questions and problems. Assign, reply and close them here.' : 'Questions about a deal, your account or how Dealflo works. The team replies here.'} />
      <Flash sp={sp} />
      {team ? <>
        <Stats items={[['Open', String(open.length), open.length ? 'gold' : ''], ['No reply yet', String(open.filter((t) => !t.reply).length), open.some((t) => !t.reply) ? 'bad' : ''], ['Assigned to me', String(open.filter((t) => t.assignee === me.id).length)], ['Oldest open', open.length ? `${Math.max(...open.map((t) => age(t.createdAt)))} days` : '—']]} />
        <nav className="row">{['Open', 'Mine', 'Closed', 'All'].map((k) => <Link key={k} className={`btn sm ${f === k ? '' : 'o'}`} href={`/support?f=${k}`} aria-current={f === k ? 'page' : undefined}>{k === 'Mine' ? 'Assigned to me' : k}</Link>)}</nav>
      </> : (
        <Card title="Ask the team"><form action={createTicket} className="form"><Back to="/support" />
          <label className="f">Subject<input name="subject" required maxLength={160} /></label>
          <label className="f">Topic<select name="topic">{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="f full">Tell us more<textarea name="body" required rows={4} maxLength={4000} /></label>
          <button className="btn g full" style={{ justifySelf: 'start' }}>Send</button></form></Card>
      )}
      {list.length ? list.map((t) => (
        <article key={t.id} className="card col">
          <div className="row between"><b>{t.subject}</b><span className="row"><Chip>{t.topic}</Chip>{t.status === 'Closed' ? <Chip>Closed</Chip> : <Chip tone={age(t.createdAt) > 2 && !t.reply ? 'bad' : 'ok'}>{age(t.createdAt) > 2 && !t.reply ? `${age(t.createdAt)} days, no reply` : 'Open'}</Chip>}</span></div>
          <span className="note">{team ? `${nm(t.userId)} · ` : ''}{ago(t.createdAt)}{t.assignee ? ` · assigned to ${nm(t.assignee)}` : ''}</span>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{t.body}</p>
          {t.reply && <div style={{ padding: '10px 12px', borderLeft: '2px solid var(--gold)', background: 'var(--soft)' }}><b>{nm(t.repliedBy)} (Dealflo):</b> {t.reply}</div>}
          {team && t.notes.map((n, i) => <div key={i} className="note" style={{ padding: '8px 10px', border: '1px dashed var(--line)', borderRadius: 8 }}>Team only · {nm(n.by)}: {n.text}</div>)}
          {team && (t.status !== 'Closed' ? <>
            <form action={ticketAction} className="row"><Back to="/support" /><Hidden name="id" value={t.id} /><Hidden name="do" value="reply" /><input className="in" name="text" required maxLength={4000} placeholder="Reply to the member" aria-label="Reply" style={{ flex: 1 }} /><button className="btn sm">Reply</button></form>
            <form action={ticketAction} className="row"><Back to="/support" /><Hidden name="id" value={t.id} /><Hidden name="do" value="note" /><input className="in" name="text" required maxLength={1000} placeholder="Note for the team only" aria-label="Team note" style={{ flex: 1 }} /><button className="btn sm o">Add note</button></form>
            <div className="row">{t.assignee !== me.id && act(t, 'assign', 'Assign to me')}{act(t, 'close', 'Close')}</div></> : act(t, 'reopen', 'Reopen'))}
        </article>)) : <Empty>{team ? 'No tickets here.' : 'No questions yet.'}</Empty>}
    </>
  );
}
