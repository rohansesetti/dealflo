import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ago } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Card, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { sendMessage } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Messages({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const [to, from, users] = await Promise.all([db().list('messages', { to: me.id }), db().list('messages', { from: me.id }), usersById()]);
  const all = [...to, ...from].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const other = (m: (typeof all)[number]) => (m.from === me.id ? m.to : m.from);
  const threads = new Map<string, (typeof all)[number]>();
  all.forEach((m) => threads.set(other(m), m));
  const withId = typeof sp.with === 'string' && users.has(sp.with) ? sp.with : [...threads.keys()].pop() ?? '';
  const convo = all.filter((m) => other(m) === withId);
  const nm = (id: string) => users.get(id)?.name ?? 'Member';
  return (
    <>
      <PageHeader icon="chat" title="Messages" />
      <Flash sp={sp} />
      <div className="split">
        <Card title={withId ? nm(withId) : 'Conversation'}>
          {withId ? <>
            <div className="col" style={{ gap: 10, maxHeight: 480, overflow: 'auto' }}>{convo.map((m) => <div key={m.id} style={{ alignSelf: m.from === me.id ? 'flex-end' : 'flex-start', maxWidth: '80%', padding: '9px 12px', borderRadius: 12, background: m.from === me.id ? 'var(--ink)' : 'var(--soft)', color: m.from === me.id ? '#fff' : undefined, whiteSpace: 'pre-wrap' }}>{m.text}<div className="note" style={{ color: m.from === me.id ? '#AEB7C6' : undefined, fontSize: 12 }}>{ago(m.createdAt)}</div></div>)}</div>
            <form action={sendMessage} className="row"><Back to={`/messages`} /><Hidden name="to" value={withId} /><textarea className="in" name="text" required rows={2} maxLength={4000} aria-label="Message" style={{ flex: 1 }} /><button className="btn">Send</button></form>
          </> : <Empty>No messages yet.</Empty>}
        </Card>
        <Card title="Conversations">{threads.size ? [...threads.entries()].reverse().map(([id, m]) => <Link key={id} href={`/messages?with=${id}`} style={{ display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'inherit', padding: '8px 0', borderTop: '1px solid var(--line)' }}><b>{nm(id)}</b><span className="note" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.text}</span></Link>) : <p className="note" style={{ margin: 0 }}>None yet.</p>}</Card>
      </div>
    </>
  );
}
