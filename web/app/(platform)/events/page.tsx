import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { fmtWhen as when } from '@/lib/format';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { rsvp, saveEvent } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Events({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const [events, rsvps, deals] = await Promise.all([db().list('events'), db().list('rsvps'), db().list('deals')]);
  const now = new Date().toISOString().slice(0, 16);
  const upcoming = events.filter((e) => e.starts >= now).sort((a, b) => a.starts.localeCompare(b.starts));
  const past = events.filter((e) => e.starts < now).sort((a, b) => b.starts.localeCompare(a.starts)).slice(0, 12);
  const mine = (eid: string) => rsvps.find((r) => r.eventId === eid && r.userId === me.id);
  const going = (eid: string) => rsvps.filter((r) => r.eventId === eid && r.status === 'Going').length + (events.find((e) => e.id === eid)?.guests.length ?? 0);
  const card = (e: (typeof events)[number], isPast = false) => {
    const r = mine(e.id), presenting = e.dealIds.map((id) => deals.find((d) => d.id === id)).filter((d) => d && visibleTo(d, me));
    return (
      <Card key={e.id} title={e.title} aside={r ? <Chip tone={r.status === 'Going' ? 'ok' : 'gold'}>{r.status === 'Going' ? "You're going" : 'Waitlist'}</Chip> : isPast ? <Chip>Past</Chip> : undefined}>
        <span className="note">{when(e.starts)}{e.place ? ` · ${e.place}` : ''}{e.online ? ' · online' : ''} · {going(e.id)}{e.capacity ? ` of ${e.capacity}` : ''} going</span>
        {e.about && <p style={{ margin: 0 }}>{e.about.length > 220 ? e.about.slice(0, 220) + '…' : e.about}</p>}
        {presenting.length > 0 && <span className="note">Presenting: {presenting.map((d) => d!.company).join(', ')}</span>}
        <div className="row">
          <Link className="btn sm o" href={`/events/${e.id}`}>{me.role === 'irm' ? 'Manage' : 'Details'}</Link>
          {!isPast && !r && <form action={rsvp}><Back to="/events" /><Hidden name="id" value={e.id} /><button className="btn sm g">I&apos;m going</button></form>}
          {!isPast && r && <form action={rsvp}><Back to="/events" /><Hidden name="id" value={e.id} /><Hidden name="cancel" value="1" /><button className="btn sm o">Can&apos;t make it</button></form>}
        </div>
      </Card>);
  };
  return (
    <>
      <PageHeader icon="calendar" title="Events" sub="Deal nights, founder demo evenings and investor sessions." />
      <Flash sp={sp} />
      {me.role === 'irm' && <Card title="New event"><details open={!events.length}><summary className="btn sm o">Create an event</summary>
        <form action={saveEvent} className="form" style={{ marginTop: 14 }}><Back to="/events" />
          <label className="f">Title<input name="title" required maxLength={160} placeholder="Dealflo deal night: March" /></label>
          <label className="f">Starts<input name="starts" type="datetime-local" required /></label>
          <label className="f">Where<input name="place" maxLength={200} placeholder="Venue and address" /></label>
          <label className="f">Online link<input name="online" type="url" placeholder="https://" /></label>
          <label className="f">Capacity<input name="capacity" type="number" min={0} placeholder="0 for no limit" /></label>
          <label className="f full">About<textarea name="about" rows={3} maxLength={4000} /></label>
          <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Founders presenting</legend><div className="row">{deals.filter((d) => ['live', 'closing', 'review'].includes(d.status)).map((d) => <label key={d.id} className="check"><input type="checkbox" name="dealIds" value={d.id} /><span>{d.company}</span></label>)}</div></fieldset>
          <span className="row full"><button className="btn g">Create</button></span>
        </form></details></Card>}
      {upcoming.length ? upcoming.map((e) => card(e)) : <Empty>No upcoming events yet.</Empty>}
      {past.length > 0 && <><h2 className="s">Past events</h2>{past.map((e) => card(e, true))}</>}
    </>
  );
}
