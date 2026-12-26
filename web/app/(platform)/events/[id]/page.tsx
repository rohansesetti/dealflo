import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { canOpenDeal, visibleTo } from '@/lib/domain';
import { usersById } from '@/lib/data';
import { Back, Card, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { addGuest, checkIn, deleteEvent, followUpEvent, rsvp, saveEvent } from '../../actions';
import { fmtWhen as when } from '@/lib/format';

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function EventPage({ params, searchParams }: P) {
  const me = await requireUser();
  const { id } = await params, sp = await searchParams;
  const e = /^[A-Za-z0-9_-]{1,120}$/.test(id) ? await db().get('events', id) : null;
  if (!e) notFound();
  const [rsvps, deals, users] = await Promise.all([db().list('rsvps', { eventId: e.id }), db().list('deals'), usersById()]);
  const here = `/events/${e.id}`, team = me.role === 'irm', mine = rsvps.find((r) => r.userId === me.id);
  const started = e.starts < new Date().toISOString().slice(0, 16);
  const going = rsvps.filter((r) => r.status === 'Going');
  const presenting = e.dealIds.map((x) => deals.find((d) => d.id === x)).filter((d) => d && visibleTo(d, me));
  return (
    <>
      <nav className="note"><Link href="/events">Events</Link> / {e.title}</nav>
      <PageHeader title={e.title} sub={`${when(e.starts)}${e.place ? ` · ${e.place}` : ''}`}>
        {!started && !mine && <form action={rsvp}><Back to={here} /><Hidden name="id" value={e.id} /><button className="btn sm g">I&apos;m going</button></form>}
        {mine && <Chip tone={mine.status === 'Going' ? 'ok' : 'gold'}>{mine.status === 'Going' ? "You're going" : 'Waitlist'}</Chip>}
        {e.online && (mine?.status === 'Going' || team) && <a className="btn sm o" href={e.online} target="_blank" rel="noopener noreferrer">Join online ↗</a>}
      </PageHeader>
      <Flash sp={sp} />
      {e.about && <Card><p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{e.about}</p></Card>}
      {presenting.length > 0 && <Card title="Founders presenting"><div className="row">{presenting.map((d) => canOpenDeal(d!, me) ? <Link key={d!.id} className="btn sm o" href={`/deals/${d!.id}`}>{d!.company} · {d!.sector}</Link> : <Chip key={d!.id}>{d!.company} · {d!.sector}</Chip>)}</div></Card>}
      {team && <>
        <Stats items={[['Members going', String(going.length)], ['Guests', String(e.guests.length)], ['Waitlist', String(rsvps.length - going.length)], ['Checked in', String(rsvps.filter((r) => r.checkedIn).length + e.guests.filter((g) => g.checkedIn).length), 'ok']]} />
        <Card title="Guest list and check-in" aside={started && !e.followedUp ? <form action={followUpEvent}><Back to={here} /><Hidden name="id" value={e.id} /><button className="btn sm g">Set follow-ups for everyone who came</button></form> : e.followedUp ? <Chip tone="ok">Follow-ups set</Chip> : undefined}>
          <form action={addGuest} className="row"><Back to={here} /><Hidden name="id" value={e.id} /><input className="in" name="email" type="email" required placeholder="Guest email" aria-label="Guest email" /><input className="in" name="name" maxLength={120} placeholder="Name (optional)" aria-label="Guest name" /><button className="btn sm o">Add guest</button></form>
          <p className="note" style={{ margin: 0 }}>Guests don&apos;t need an account. Anyone in your outreach list keeps their name, and moves to Replied when you set follow-ups.</p>
          <Table head={['Name', 'Type', 'Status', 'Checked in']} empty="Nobody yet."
            rows={[...rsvps.map((r) => [users.get(r.userId)?.name ?? 'Member', users.get(r.userId)?.role ?? '', <Chip key="s" tone={r.status === 'Going' ? 'ok' : 'gold'}>{r.status}</Chip>,
              <form key="c" action={checkIn}><Back to={here} /><Hidden name="id" value={e.id} /><Hidden name="who" value={`u:${r.userId}`} /><button className={`btn xs ${r.checkedIn ? '' : 'o'}`}>{r.checkedIn ? '✓ In' : 'Check in'}</button></form>]),
              ...e.guests.map((g) => [g.name, 'Guest', <Chip key="s">Invited</Chip>, <form key="c" action={checkIn}><Back to={here} /><Hidden name="id" value={e.id} /><Hidden name="who" value={`g:${g.email}`} /><button className={`btn xs ${g.checkedIn ? '' : 'o'}`}>{g.checkedIn ? '✓ In' : 'Check in'}</button></form>])]} />
        </Card>
        <Card title="Edit event"><details><summary className="btn sm o">Edit details</summary>
          <form action={saveEvent} className="form" style={{ marginTop: 14 }}><Back to={here} /><Hidden name="id" value={e.id} />
            <label className="f">Title<input name="title" required maxLength={160} defaultValue={e.title} /></label>
            <label className="f">Starts<input name="starts" type="datetime-local" required defaultValue={e.starts} /></label>
            <label className="f">Where<input name="place" maxLength={200} defaultValue={e.place} /></label>
            <label className="f">Online link<input name="online" type="url" defaultValue={e.online} /></label>
            <label className="f">Capacity<input name="capacity" type="number" min={0} defaultValue={e.capacity || ''} /></label>
            <label className="f full">About<textarea name="about" rows={3} maxLength={4000} defaultValue={e.about} /></label>
            <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Founders presenting</legend><div className="row">{deals.filter((d) => ['live', 'closing', 'review'].includes(d.status) || e.dealIds.includes(d.id)).map((d) => <label key={d.id} className="check"><input type="checkbox" name="dealIds" value={d.id} defaultChecked={e.dealIds.includes(d.id)} /><span>{d.company}</span></label>)}</div></fieldset>
            <span className="row full"><button className="btn g">Save</button></span></form>
          <form action={deleteEvent} style={{ marginTop: 10 }}><Back to="/events" /><Hidden name="id" value={e.id} /><button className="btn xs o">Delete event</button></form></details></Card>
      </>}
    </>
  );
}
