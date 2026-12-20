import type { Metadata } from 'next';
import { store, type Application } from '@/lib/store';
import { requireUser } from '@/lib/auth';
import { slotLabel, ukToday } from '@/lib/slots';
import { TeamActions } from '@/components/TeamActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Applications & calls · Dealflo', robots: { index: false, follow: false } };

const ROLE: Record<string, string> = { founder: 'Founder', investor: 'Investor', dealmaker: 'Dealmaker' };

function details(a: Application): [string, string | undefined][] {
  if (a.role === 'founder') return [['Stage', a.stage], ['Sector', a.sector], ['Raising', a.raising]];
  if (a.role === 'investor') return [['Invests as', a.itype], ['Cheque', a.ticket], ['Focus', a.focus]];
  return [];
}
function story(a: Application): string {
  if (a.role === 'founder') return a.summary ?? '';
  if (a.role === 'investor') return a.looking ?? '';
  return [a.network, a.dealsNow].filter(Boolean).join('\n\n');
}

// Team only (IRM accounts). Links are only ever https (checked when saved), and React escapes all text.
export default async function TeamPage() {
  await requireUser(['irm']);
  const apps = await store().listApplications();
  const today = ukToday();
  return (
    <div className="tm">
      <h1>Applications &amp; calls</h1>
      <p className="tm-sub">People who sent their material and booked an intro call from the homepage.</p>
      {apps.length === 0 && <p className="tm-empty">No applications yet.</p>}
      {apps.map((a) => {
        const links = ([['Pitch deck', a.deck], ['Financial model', a.model], ['Website', a.website], ['LinkedIn', a.linkedin]] as const).filter(([, u]) => u);
        return (
          <article key={a.id} className="tm-card">
            <header>
              <div>
                <h2>{a.name}{a.org && <span> · {a.org}</span>}</h2>
                <p>{ROLE[a.role]} · <a href={`mailto:${a.email}`}>{a.email}</a> · sent {new Date(a.createdAt).toLocaleDateString('en-GB')}</p>
              </div>
            </header>
            <div className="tm-grid">
              <div className="tm-body">
                {details(a).filter(([, v]) => v).map(([k, v]) => <p key={k}><span>{k}</span> {v}</p>)}
                <p className="tm-links">{links.length ? links.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer">{l}</a>) : <span>No links</span>}</p>
                {story(a) && <p className="tm-story">{story(a)}</p>}
              </div>
              <div className="tm-call">
                {a.slot ? <><span>Intro call{a.slot.slice(0, 10) < today ? ' (past)' : ''}</span><b>{slotLabel(a.slot)}</b></> : <span>Sent material, no time picked yet</span>}
                <TeamActions id={a.id} status={a.status} meetLink={a.meetLink} email={a.email} name={a.name} slot={a.slot} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
