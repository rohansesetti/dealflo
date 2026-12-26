import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ago } from '@/lib/format';
import { canMessage, inbox, loadConversation } from '@/lib/messages';
import { Card, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { LiveThread } from '@/components/LiveThread';
import { sendMessage } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const ID = /^[\w-]{1,80}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;

export default async function Messages({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const rows = await inbox(me.id);
  const asked = typeof sp.with === 'string' && ID.test(sp.with) ? sp.with : '';
  const withId = asked || rows[0]?.otherId || '';
  const before = typeof sp.before === 'string' && ISO.test(sp.before) ? sp.before : undefined;

  const ids = [...new Set([withId, ...rows.map((r) => r.otherId)].filter(Boolean))];
  const people = new Map((await Promise.all(ids.map((i) => db().get('users', i)))).filter((u) => !!u).map((u) => [u!.id, u!]));
  const other = withId ? people.get(withId) : undefined;
  const nm = (i: string) => people.get(i)?.name ?? 'Member';

  const convo = other ? await loadConversation(me.id, other.id, before) : null;
  const blocked = other ? await canMessage(me, other) : null;
  const unread = rows.reduce((n, r) => n + (r.otherId === other?.id ? 0 : r.unread), 0);
  const earlier = convo?.more ? `/messages?with=${other!.id}&before=${encodeURIComponent(convo.items[0]!.at)}` : undefined;

  return (
    <>
      <PageHeader icon="chat" title="Messages" sub={unread ? `${unread} unread in other conversations.` : 'Messages are encrypted when stored. The team can review conversations for compliance; every review is logged.'} />
      <Flash sp={sp} />
      <div className="split">
        <Card title={other ? other.name + (other.org ? ` · ${other.org}` : '') : 'Conversation'}>
          {other && convo ? <>
            {convo.items.length ? <LiveThread key={other.id + (before ?? '')} withId={other.id} initial={convo.items} earlier={earlier} /> : <p className="note" style={{ marginTop: 0 }}>No messages yet. Say hello.</p>}
            {blocked ? <p className="note" role="status">{blocked}</p> : (
              <form action={sendMessage} className="row" style={{ marginTop: 12 }}>
                <Hidden name="to" value={other.id} />
                <textarea className="in" name="text" required rows={2} maxLength={4000} aria-label={`Message ${other.name}`} style={{ flex: 1 }} />
                <button className="btn">Send</button>
              </form>
            )}
          </> : <Empty>No messages yet. Open a deal or a member’s profile to start a conversation.</Empty>}
        </Card>
        <Card title="Conversations">
          {rows.length ? rows.map((r) => (
            <Link key={r.otherId} href={`/messages?with=${r.otherId}`} aria-current={r.otherId === other?.id ? 'page' : undefined}
              style={{ display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'inherit', padding: '8px 0', borderTop: '1px solid var(--line)', fontWeight: r.unread ? 600 : undefined }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{nm(r.otherId)}</b>{r.unread ? <span className="chip" aria-label={`${r.unread} unread`}>{r.unread}</span> : <span className="note">{ago(r.lastAt)}</span>}</span>
              <span className="note" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.lastMine ? 'You: ' : ''}{r.last}</span>
            </Link>
          )) : <p className="note" style={{ margin: 0 }}>None yet.</p>}
        </Card>
      </div>
    </>
  );
}
