import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, REQUEST_TYPES, TICKET_STATUSES, type Ticket } from '@/lib/db';
import { ago } from '@/lib/format';
import { usersById } from '@/lib/data';
import { conversation, isOpenTicket, overdue, ticketStatus, when } from '@/lib/tickets';
import { Back, Card, Chip, Empty, Flash, PageHeader, Stats } from '@/components/ui';
import { createRequest } from './actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const MEMBER_TYPES: Record<string, string[]> = {
  investor: ['Find me deals', 'Tax relief and certificates', 'Book a call with the team', 'A deal', 'Introduce me to someone'],
  founder: ['Help with my raise', 'Introduce me to someone', 'Book a call with the team', 'A deal'],
  partner: ['Book a call with the team', 'Introduce me to someone', 'Tax relief and certificates'],
};
const tone = (s: string) => (s === 'Done' ? '' : s === 'Waiting on member' ? 'blue' : s === 'New' ? 'gold' : 'ok') as 'gold' | 'ok' | 'blue' | '';

export default async function Requests({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const team = me.role === 'irm';
  const all = team ? await db().list('tickets') : await db().list('tickets', { userId: me.id });
  const users = await usersById();
  const nm = (id?: string) => (id ? users.get(id)?.name ?? 'Member' : '');
  const now = Date.now();

  if (!team) {
    const types = [...(MEMBER_TYPES[me.role] ?? []), ...REQUEST_TYPES.filter((t) => !(MEMBER_TYPES[me.role] ?? []).includes(t))];
    const pre = typeof sp.topic === 'string' && (REQUEST_TYPES as readonly string[]).includes(sp.topic) ? sp.topic : types[0];
    const ref = typeof sp.ref === 'string' ? sp.ref.replace(/[^\w-]/g, '').slice(0, 60) : '';
    const mine = all.sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt));
    return (
      <>
        <PageHeader icon="help" title="Requests" sub="Ask the team for anything: deals that fit you, an introduction, help with your raise, your tax certificates, or a problem with the site. We reply here and by email." />
        <Flash sp={sp} />
        <Card title="New request"><form action={createRequest} className="form"><Back to="/support" />
          {ref && <input type="hidden" name="ref" value={ref} />}
          <label className="f">What do you need?<select name="topic" defaultValue={pre}>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label className="f">Subject<input name="subject" required maxLength={160} defaultValue={ref ? 'Something went wrong on the site' : ''} /></label>
          <label className="f full">Details<textarea name="body" required rows={4} maxLength={4000} placeholder="The more you tell us, the faster we can help: what you’re looking for, amounts, dates, names." /></label>
          <button className="btn full" style={{ justifySelf: 'start' }}>Send request</button></form></Card>
        <h2 className="h2">Your requests</h2>
        {mine.length ? <div className="tl">{mine.map((t) => { const s = ticketStatus(t), last = conversation(t).at(-1)!; return (
          <Link key={t.id} href={`/support/${t.id}`} className="tl-row">
            <span className="grow"><b>{t.subject}</b><span className="note">{t.topic} · {last.team ? `Team replied ${ago(last.at)}` : `Sent ${ago(last.at)}`}</span></span>
            <Chip tone={tone(s)}>{s === 'Waiting on member' ? 'Replied' : s}</Chip>
          </Link>); })}</div> : <Empty>No requests yet.</Empty>}
      </>
    );
  }

  // Team: the desk.
  const view = ['todo', 'mine', 'unassigned', 'waiting', 'done', 'all'].includes(String(sp.v)) ? String(sp.v) : 'todo';
  const type = typeof sp.type === 'string' && (REQUEST_TYPES as readonly string[]).includes(sp.type) ? sp.type : '';
  const open = all.filter(isOpenTicket);
  const pick = (t: Ticket) => { const s = ticketStatus(t); return view === 'todo' ? s === 'New' || s === 'In progress' : view === 'mine' ? isOpenTicket(t) && t.assignee === me.id : view === 'unassigned' ? isOpenTicket(t) && !t.assignee : view === 'waiting' ? s === 'Waiting on member' : view === 'done' ? s === 'Done' : true; };
  const rank = { Urgent: 0, High: 1, Normal: 2 } as const;
  const list = all.filter((t) => pick(t) && (!type || t.topic === type)).sort((a, b) => view === 'done' || view === 'all' ? (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt) : rank[a.priority ?? 'Normal'] - rank[b.priority ?? 'Normal'] || (a.due ?? '9').localeCompare(b.due ?? '9'));
  const doneWeek = all.filter((t) => ticketStatus(t) === 'Done' && t.doneAt && now - new Date(t.doneAt).getTime() < 7 * 86400_000);
  const tabs: [string, string, number][] = [['todo', 'To do', open.filter((t) => ['New', 'In progress'].includes(ticketStatus(t))).length], ['mine', 'Mine', open.filter((t) => t.assignee === me.id).length], ['unassigned', 'Unassigned', open.filter((t) => !t.assignee).length], ['waiting', 'Waiting on member', open.filter((t) => ticketStatus(t) === 'Waiting on member').length], ['done', 'Done', all.length - open.length], ['all', 'All', all.length]];
  const q = (v: string) => `/support?v=${v}${type ? `&type=${encodeURIComponent(type)}` : ''}`;
  return (
    <>
      <PageHeader icon="inbox" title="Requests" sub="Everything members have asked the team for. Pick one up, reply, and mark it done. Members get an email each time you reply." />
      <Flash sp={sp} />
      <Stats items={[['Open', String(open.length), open.length ? 'gold' : ''], ['Not picked up', String(open.filter((t) => ticketStatus(t) === 'New').length)], ['Past reply-by', String(open.filter((t) => overdue(t, now)).length), open.some((t) => overdue(t, now)) ? 'bad' : ''], ['Done this week', String(doneWeek.length), 'ok']]} />
      <nav className="tabs" aria-label="Request views">{tabs.map(([k, l, n]) => <Link key={k} href={q(k)} aria-current={view === k ? 'page' : undefined}>{l}<span>{n}</span></Link>)}</nav>
      <form className="row" role="search"><input type="hidden" name="v" value={view} /><select className="in" name="type" defaultValue={type} aria-label="Type of request"><option value="">Every type</option>{REQUEST_TYPES.map((t) => <option key={t}>{t}</option>)}</select><button className="btn sm o">Filter</button></form>
      {list.length ? <div className="tl">{list.map((t) => { const s = ticketStatus(t), late = overdue(t, now), u = users.get(t.userId); return (
        <Link key={t.id} href={`/support/${t.id}`} className="tl-row">
          <span className={`pri p-${(t.priority ?? 'Normal').toLowerCase()}`} title={`${t.priority ?? 'Normal'} priority`} aria-label={`${t.priority ?? 'Normal'} priority`} />
          <span className="grow"><b>{t.subject}</b><span className="note">{u?.name ?? 'Member'}{u?.org ? `, ${u.org}` : ''} · {t.topic} · {ago(t.createdAt)}</span></span>
          <span className="tl-meta">{t.assignee ? <span className="note">{nm(t.assignee) === me.name ? 'You' : nm(t.assignee)}</span> : <Chip tone="gold">Unassigned</Chip>}
            {s !== 'Done' && s !== 'Waiting on member' && t.due && <span className={`note${late ? ' late' : ''}`}>{late ? 'Late: was due ' : 'Reply by '}{when(t.due)}</span>}
            <Chip tone={tone(s)}>{s}</Chip></span>
        </Link>); })}</div> : <Empty>{view === 'todo' ? 'Nothing waiting on the team.' : 'No requests here.'}</Empty>}
      <p className="note">Types members see first: investors, deals and certificates; founders, help with a raise; partner firms, calls and introductions. {TICKET_STATUSES.join(' → ')}.</p>
    </>
  );
}
