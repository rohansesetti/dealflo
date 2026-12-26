import { requireAdmin } from '@/lib/admin';
import { db } from '@/lib/db';
import { ago } from '@/lib/format';
import { migrateMessages, openText } from '@/lib/messages';
import { Back, Card, Flash, Hidden, PageHeader, Table } from '@/components/ui';
import { AdminTabs } from '../ui';
import { reviewConversation } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const WINDOW = 15 * 60_000;

// Compliance review of member conversations. The list shows who talked and when, never what was said.
// Reading a conversation needs a reason; the reason goes in the activity log and opens it for 15 minutes.
export default async function MessageReview({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  await migrateMessages();
  const pair = typeof sp.pair === 'string' && /^[\w-]{1,80}~[\w-]{1,80}$/.test(sp.pair) ? sp.pair : '';
  const [threads, users, log] = await Promise.all([db().list('threads'), db().list('users'), pair ? db().list('audit', { by: me.id, target: pair }) : Promise.resolve([])]);
  const nm = new Map(users.map((u) => [u.id, `${u.name}${u.org ? ` (${u.org})` : ''}`]));
  const who = (p: string) => p.split('~').map((x) => nm.get(x) ?? 'A member').join(' and ');
  const open = !!pair && log.some((r) => r.action === 'Opened a member conversation' && Date.now() - Date.parse(r.at) < WINDOW);
  const msgs = open ? (await db().list('messages', { pair })).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : [];
  const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

  return (
    <>
      <PageHeader icon="chat" title="Message review" sub="For complaints, compliance and safety checks. You see who talked and when; to read a conversation, give a reason. It goes in the activity log and the conversation stays open to you for 15 minutes." />
      <AdminTabs at="/admin/messages" />
      <Flash sp={sp} />
      {pair && (open ? (
        <Card title={who(pair)}>
          <Table head={['When', 'From', 'Message']} empty="No messages." rows={msgs.map((m) => [when(m.createdAt), nm.get(m.from) ?? 'A member', <span key="t" style={{ whiteSpace: 'pre-wrap' }}>{openText(m.text)}</span>])} />
        </Card>
      ) : <Card title={who(pair)}><p className="note" style={{ marginTop: 0 }}>Give a reason below to open this conversation.</p></Card>)}
      <Table head={['People', 'Messages', 'Last message', 'Open']} empty="No conversations yet."
        rows={threads.sort((a, b) => b.lastAt.localeCompare(a.lastAt)).slice(0, 300).map((t) => [who(t.id), String(t.count), ago(t.lastAt),
          <form key="f" action={reviewConversation} className="row" style={{ gap: 6 }}>
            <Back to="/admin/messages" /><Hidden name="pair" value={t.id} />
            <input className="in" name="reason" required minLength={10} maxLength={300} placeholder="Reason, e.g. complaint ref" aria-label={`Reason to open ${who(t.id)}`} style={{ minWidth: 200 }} />
            <button className="btn sm o">Open</button>
          </form>])} />
    </>
  );
}
