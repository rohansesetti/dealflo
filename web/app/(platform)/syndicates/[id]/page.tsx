import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { dealStats, isOpen } from '@/lib/domain';
import { onboarded } from '@/lib/onboarding';
import { money } from '@/lib/format';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { RoundMeter } from '@/components/RoundMeter';
import { decideApplicant, joinSyndicate, pickDeal } from '../../actions';

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SyndicatePage({ params, searchParams }: P) {
  const me = await requireUser(['investor', 'dealmaker', 'irm']);
  const sp = await searchParams;
  const s = await db().get('syndicates', (await params).id);
  if (!s) notFound();
  const lead = s.leadId === me.id || me.role === 'irm', member = s.members.includes(me.id);
  if (!lead && s.status !== 'Approved') notFound();
  const [deals, commits, users] = await Promise.all([db().list('deals'), db().list('commits'), db().list('users')]);
  const who = (id: string) => users.find((u) => u.id === id);
  // Members who are fully set up see the deals; everyone else sees only that the lead has picks.
  const canSeeDeals = lead || (member && onboarded(me));
  const picks = Object.entries(s.picks).map(([id, note]) => ({ d: deals.find((x) => x.id === id), note })).filter((p) => p.d);
  const open = deals.filter((d) => isOpen(d) && !d.private && !(d.id in s.picks));
  return (
    <>
      <nav className="note"><Link href="/syndicates">Syndicates</Link></nav>
      <PageHeader title={s.name} sub={s.thesis}>{s.status !== 'Approved' && <Chip tone="gold">{s.status}</Chip>}</PageHeader>
      <Flash sp={sp} />
      <dl className="terms">
        <div><dt>Lead</dt><dd>{who(s.leadId)?.name ?? 'Lead'}</dd></div>
        <div><dt>Members</dt><dd>{s.members.length}</dd></div>
        <div><dt>Lead&apos;s carry</dt><dd>{s.carry}%</dd></div>
        <div><dt>Typical ticket</dt><dd>{s.minTicket ? money(s.minTicket) : 'Any'}</dd></div>
      </dl>
      {me.role === 'investor' && (member
        ? <form action={joinSyndicate}><Back to={`/syndicates/${s.id}`} /><Hidden name="id" value={s.id} /><Hidden name="leave" value="1" /><button className="btn sm o">Leave syndicate</button></form>
        : !s.applicants.includes(me.id) && <form action={joinSyndicate}><Back to={`/syndicates/${s.id}`} /><Hidden name="id" value={s.id} /><button className="btn sm">Ask to join</button></form>)}
      <section className="col">
        <h2 className="s">Deals the lead is backing</h2>
        {!canSeeDeals ? <p className="note" style={{ margin: 0 }}>{picks.length ? `${picks.length} deal${picks.length === 1 ? '' : 's'}. ` : ''}Members who have finished getting set up can see them.</p>
          : picks.length ? <div className="matches">{picks.map(({ d, note }) => { const st = dealStats(d!, commits); return (
            <article key={d!.id} className="mrow" style={{ gridTemplateColumns: '44px minmax(0,1.3fr) minmax(160px,1fr) auto' }}>
              <span className="logo" aria-hidden="true">{d!.company.slice(0, 2).toUpperCase()}</span>
              <div style={{ minWidth: 0 }}><h3><Link className="stretch" href={`/deals/${d!.id}`}>{d!.company}</Link></h3><p style={{ whiteSpace: 'normal' }}>&ldquo;{note}&rdquo;</p></div>
              <div className="col" style={{ gap: 6 }}><RoundMeter hard={st.hard} soft={st.soft} round={st.round} minClose={d!.minClose} /><span className="note">{money(st.hard + st.soft)} of {money(st.round)}</span></div>
              {lead ? <form action={pickDeal} style={{ position: 'relative', zIndex: 2 }}><Back to={`/syndicates/${s.id}`} /><Hidden name="id" value={s.id} /><Hidden name="dealId" value={d!.id} /><Hidden name="remove" value="1" /><button className="btn xs o">Remove</button></form> : <span />}
            </article>); })}</div> : <Empty>No picks yet.</Empty>}
      </section>
      {lead && (
        <>
          {s.applicants.length > 0 && <Card title={`Requests to join (${s.applicants.length})`}>
            <ul className="tdl">{s.applicants.map((a) => <li key={a}><span className="grow"><b>{who(a)?.name}</b><span className="note">{who(a)?.org}</span></span>
              <form action={decideApplicant} className="row" style={{ gap: 6 }}><Back to={`/syndicates/${s.id}`} /><Hidden name="id" value={s.id} /><Hidden name="userId" value={a} /><button name="decision" value="accept" className="btn xs">Accept</button><button name="decision" value="decline" className="btn xs o">Decline</button></form></li>)}</ul>
          </Card>}
          <Card title="Back a deal">
            {s.status !== 'Approved' ? <p className="note" style={{ margin: 0 }}>The team needs to approve the syndicate before you can pick deals.</p> : open.length ? (
              <form action={pickDeal} className="form"><Back to={`/syndicates/${s.id}`} /><Hidden name="id" value={s.id} />
                <label className="f">Deal<select name="dealId" required>{open.map((d) => <option key={d.id} value={d.id}>{d.company}: {d.tagline.slice(0, 60)}</option>)}</select></label>
                <label className="f full">Why you&apos;re backing it (members see this)<textarea name="note" required maxLength={600} /></label>
                <p className="note full" style={{ margin: 0 }}>Members get a message. Say why you like it and what the risks are; don&apos;t promise returns.</p>
                <div className="full"><button className="btn">Add to the syndicate</button></div>
              </form>) : <p className="note" style={{ margin: 0 }}>No open deals to add right now.</p>}
          </Card>
          {s.members.length > 0 && <Card title={`Members (${s.members.length})`}><p style={{ margin: 0 }}>{s.members.map((m) => who(m)?.name).filter(Boolean).join(', ')}</p></Card>}
        </>
      )}
    </>
  );
}
