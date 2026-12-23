import Link from 'next/link';
import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { usersById } from '@/lib/data';
import { MODULE, canEdit } from '@/lib/modules';
import { ago, fmtWhen, money } from '@/lib/format';
import { Back, Card, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { deleteRecord, saveRecord } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Feed({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const [posts, deals, updates, events, users] = await Promise.all([db().list('records', { module: 'posts' }), db().list('deals'), db().list('updates'), db().list('events'), usersById()]);
  const nm = (id: string) => users.get(id)?.name ?? 'A member';
  const items: { at: string; icon: string; body: ReactNode; key: string }[] = [
    ...posts.map((p) => ({ at: p.createdAt, icon: nm(p.userId).slice(0, 1), key: p.id, body: <><b>{p.userId === me.id ? 'You' : nm(p.userId)}</b> <span className="note">· {users.get(p.userId)?.role === 'irm' ? 'Dealflo team' : users.get(p.userId)?.role}</span><p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{String(p.data.text)}</p>{p.data.link ? <a href={String(p.data.link)} target="_blank" rel="noopener noreferrer">{String(p.data.link).replace(/^https:\/\//, '').slice(0, 60)} ↗</a> : null}
      {canEdit(p, me) && <form action={deleteRecord} style={{ marginTop: 6 }}><Back to="/feed" /><Hidden name="id" value={p.id} /><button className="btn xs o">Delete</button></form>}</> })),
    ...deals.filter((d) => ['live', 'closing', 'closed'].includes(d.status) && visibleTo(d, me)).map((d) => ({ at: d.createdAt, icon: '◆', key: 'd' + d.id, body: <><b>{d.company}</b> {d.status === 'closed' ? 'closed its round' : `is raising ${money(d.round)}`} <span className="note">· {d.sector} · {d.stage}{d.relief !== 'None' ? ` · ${d.relief}` : ''}</span>{['investor', 'irm'].includes(me.role) && <><br /><Link href={`/deals/${d.id}`}>See the deal</Link></>}</> })),
    ...updates.filter((u) => { const d = deals.find((x) => x.id === u.dealId); return d && visibleTo(d, me); }).map((u) => ({ at: u.createdAt, icon: '✎', key: 'u' + u.id, body: <><b>{deals.find((x) => x.id === u.dealId)?.company}</b> sent investors an update <span className="note">· for investors in the deal room</span></> })),
    ...events.map((e) => ({ at: e.createdAt, icon: '◷', key: 'e' + e.id, body: <><b>New event:</b> <Link href={`/events/${e.id}`}>{e.title}</Link> <span className="note">· {fmtWhen(e.starts)}</span></> })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60);
  const m = MODULE.get('posts')!;
  return (
    <>
      <PageHeader icon="activity" title="Feed" sub="What's happening on Dealflo, and news from members." />
      <Flash sp={sp} />
      <Card><form action={saveRecord} className="col" style={{ gap: 8 }}><Back to="/feed" /><Hidden name="module" value={m.id} />
        <textarea className="in" name="text" rows={3} maxLength={5000} required placeholder="Share news, a milestone or a question" aria-label="Post" />
        <span className="row"><input className="in" name="link" type="url" placeholder="Link (optional)" aria-label="Link" style={{ flex: '1 1 240px' }} /><button className="btn g">Post</button></span></form></Card>
      {items.length ? <div className="feed">{items.map((x) => <div key={x.key}><i aria-hidden="true">{x.icon}</i><div style={{ flex: 1 }}>{x.body}<br /><span className="note">{ago(x.at)}</span></div></div>)}</div> : <Empty>Nothing here yet.</Empty>}
    </>
  );
}
