import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { usersById } from '@/lib/data';
import { canSee, MODULE } from '@/lib/modules';
import { fmtDay, today, addDays } from '@/lib/format';
import { Chip, Empty, PageHeader } from '@/components/ui';

type Item = { day: string; time: string; text: string; href: string; tone?: 'gold' | 'ok' | 'bad' | 'blue' };
export default async function Calendar() {
  const me = await requireUser();
  const d = db();
  const [events, rsvps, records, deals, commits, saved, tasks, touch, prospects, users] = await Promise.all([d.list('events'), d.list('rsvps', { userId: me.id }), d.list('records'), d.list('deals'), d.list('commits', { userId: me.id }), d.list('saved', { userId: me.id }), d.list('tasks', { userId: me.id }),
    me.role === 'irm' ? d.list('touch', { irmId: me.id }) : Promise.resolve([]), me.role === 'irm' ? d.list('prospects') : Promise.resolve([]), usersById()]);
  const t0 = today(), end = addDays(t0, 60);
  const items: Item[] = [];
  const going = new Set(rsvps.map((r) => r.eventId));
  events.filter((e) => me.role === 'irm' || going.has(e.id)).forEach((e) => items.push({ day: e.starts.slice(0, 10), time: e.starts.slice(11), text: e.title, href: `/events/${e.id}`, tone: 'gold' }));
  for (const r of records) {
    const m = MODULE.get(r.module); if (!m || !['calls', 'hours', 'mentors'].includes(m.id) || !r.data.when || !canSee(m, r, me)) continue;
    const mineSlot = r.userId === me.id || r.data.with === me.id || r.data.bookedBy === me.id;
    if (!mineSlot || (m.id !== 'calls' && !r.data.bookedBy)) continue;
    const other = r.userId === me.id ? String(r.data.with ?? r.data.bookedBy ?? '') : r.userId;
    items.push({ day: String(r.data.when).slice(0, 10), time: String(r.data.when).slice(11), text: `${m.id === 'calls' ? 'Call' : m.title.replace(/s$/, '')}${other ? ` with ${users.get(other)?.name ?? 'a member'}` : ''}${r.data.topic ? `: ${String(r.data.topic)}` : ''}`, href: `/t/${m.id}`, tone: 'blue' });
  }
  const watch = new Set([...commits.map((c) => c.dealId), ...saved.map((s) => s.dealId)]);
  deals.filter((x) => x.closes && ['live', 'closing'].includes(x.status) && visibleTo(x, me) && (me.role === 'irm' || x.founderId === me.id || watch.has(x.id))).forEach((x) => items.push({ day: x.closes, time: '', text: `${x.company} round closes`, href: me.role === 'investor' ? `/deals/${x.id}` : `/my-deals/${x.id}`, tone: 'bad' }));
  tasks.filter((x) => x.due && !x.done).forEach((x) => items.push({ day: x.due, time: '', text: x.text, href: '/dashboard' }));
  touch.filter((x) => !x.done && x.next).forEach((x) => items.push({ day: x.next, time: '', text: `Follow up ${users.get(x.investorId)?.name ?? 'investor'}`, href: '/crm' }));
  prospects.filter((p) => p.next && (!p.ownerId || p.ownerId === me.id) && ['New', 'Contacted', 'Replied', 'Call booked'].includes(p.stage)).forEach((p) => items.push({ day: p.next!, time: '', text: `Outreach: ${p.name}`, href: '/outreach' }));
  { const y = t0 > `${t0.slice(0, 4)}-04-05` ? +t0.slice(0, 4) + 1 : +t0.slice(0, 4); items.push({ day: `${y}-04-05`, time: '', text: 'Tax year ends: last day for SEIS/EIS shares to count this year', href: me.role === 'investor' ? '/relief' : '/calendar', tone: 'bad' }); }
  const overdue = items.filter((x) => x.day < t0 && x.tone !== 'gold');
  const ahead = items.filter((x) => x.day >= t0 && x.day <= end).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  const days = [...new Set(ahead.map((x) => x.day))];
  return (
    <>
      <PageHeader icon="calendar" title="Calendar" sub="The next 60 days: events, calls, round closes and follow-ups." />
      {overdue.length > 0 && <div className="card col"><b>Overdue · {overdue.length}</b>{overdue.slice(0, 10).map((x, i) => <Link key={i} href={x.href}>{fmtDay(x.day)} · {x.text}</Link>)}</div>}
      {days.length ? <div className="cal">{days.map((dd) => <div key={dd} className="card col" style={{ gap: 6 }}><h3>{dd === t0 ? 'Today' : new Date(dd + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</h3>
        {ahead.filter((x) => x.day === dd).map((x, i) => <Link key={i} href={x.href} className="row" style={{ color: 'inherit', textDecoration: 'none' }}>{x.time && <Chip>{x.time}</Chip>}<Chip tone={x.tone}>{x.tone === 'gold' ? 'Event' : x.tone === 'blue' ? 'Call' : x.tone === 'bad' ? 'Deadline' : 'To do'}</Chip><span>{x.text}</span></Link>)}</div>)}</div> : <Empty>Nothing in the next 60 days.</Empty>}
    </>
  );
}
