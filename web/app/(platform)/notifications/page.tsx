import Link from 'next/link';
import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { usersById } from '@/lib/data';
import { ago, fmtWhen } from '@/lib/format';
import { inbox } from '@/lib/messages';
import { Empty, PageHeader } from '@/components/ui';

export default async function Notifications() {
  const me = await requireUser();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const d = db();
  const [msgs, alerts, questions, ndas, updates, events, requests, tickets, deals, users] = await Promise.all([
    inbox(me.id), d.list('alerts', { userId: me.id }), d.list('questions', { userId: me.id }), d.list('ndas', { userId: me.id }), d.list('updates'), d.list('events'),
    d.list('requests', { userId: me.id }), d.list('tickets', { userId: me.id }), d.list('deals'), usersById()]);
  const deal = new Map(deals.map((x) => [x.id, x]));
  const roomIn = new Set(ndas.map((n) => n.dealId));
  const items: { at: string; text: ReactNode; href: string; key: string }[] = [
    ...msgs.filter((r) => r.unread && r.lastAt > since).map((r) => ({ at: r.lastAt, key: 'm' + r.otherId, href: `/messages?with=${r.otherId}`, text: <><b>{users.get(r.otherId)?.name ?? 'A member'}</b> sent you {r.unread === 1 ? 'a message' : `${r.unread} messages`}: {r.last.slice(0, 90)}</> })),
    ...alerts.filter((a) => a.createdAt > since && !a.read).map((a) => ({ at: a.createdAt, key: a.id, href: '/requests', text: <>A new deal fits your request{me.investorCertifiedAt && deal.get(a.dealId) ? `: ${deal.get(a.dealId)!.company}` : ''}</> })),
    ...questions.filter((q) => q.answeredAt && q.answeredAt > since).map((q) => ({ at: q.answeredAt!, key: q.id, href: `/deals/${q.dealId}#questions`, text: <>The founder of <b>{deal.get(q.dealId)?.company}</b> answered your question</> })),
    ...updates.filter((u) => roomIn.has(u.dealId) && u.createdAt > since).map((u) => ({ at: u.createdAt, key: u.id, href: `/deals/${u.dealId}`, text: <><b>{deal.get(u.dealId)?.company}</b> sent an update: {u.title}</> })),
    ...events.filter((e) => e.createdAt > since && e.starts > new Date().toISOString().slice(0, 16)).map((e) => ({ at: e.createdAt, key: e.id, href: `/events/${e.id}`, text: <>New event: <b>{e.title}</b>, {fmtWhen(e.starts)}</> })),
    ...requests.filter((r) => r.handledAt && r.handledAt > since).map((r) => ({ at: r.handledAt!, key: r.id, href: '/requests', text: <>The team replied to your deal request <b>{r.title}</b></> })),
    ...tickets.filter((t) => t.reply && t.createdAt > since).map((t) => ({ at: t.createdAt, key: t.id, href: '/support', text: <>Support replied: <b>{t.subject}</b></> })),
    ...deals.filter((x) => x.status === 'live' && x.private && (x.invited ?? []).includes(me.id) && visibleTo(x, me)).map((x) => ({ at: x.createdAt, key: 'p' + x.id, href: `/deals/${x.id}`, text: <>You&apos;re invited to a private round: <b>{x.company}</b></> })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80);
  return (
    <>
      <PageHeader icon="bell" title="Notifications" sub="The last 30 days." />
      {items.length ? <div className="feed">{items.map((x) => <div key={x.key}><i aria-hidden="true">•</i><div style={{ flex: 1 }}><Link href={x.href} style={{ color: 'inherit' }}>{x.text}</Link><br /><span className="note">{ago(x.at)}</span></div></div>)}</div> : <Empty>Nothing new.</Empty>}
    </>
  );
}
