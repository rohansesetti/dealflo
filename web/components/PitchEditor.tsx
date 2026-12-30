import type { Deal } from '@/lib/db';
import { MAX_PITCHES, pitchesOf } from '@/lib/pitches';
import { addPitch, removePitch } from '@/app/(platform)/actions';
import { Back, Card, Chip, Hidden } from './ui';

/** Where a founder (or the team) adds the decks and videos investors see on the deal page. */
export function PitchEditor({ d, back }: { d: Deal; back: string }) {
  const items = pitchesOf(d);
  return (
    <Card title="Pitch decks and videos" id="pitches">
      <p className="note" style={{ margin: 0 }}>These show near the top of your deal page, in this order.</p>
      {items.map((p) => <div key={p.id} className="row between"><span>{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a> : p.title} <Chip>{p.kind === 'deck' ? 'Deck' : 'Video'}</Chip> {p.nda && <Chip tone="ink">After NDA</Chip>}</span><form action={removePitch}><Back to={back} /><Hidden name="dealId" value={d.id} /><Hidden name="id" value={p.id} /><button className="btn xs o" aria-label={`Remove ${p.title}`}>Remove</button></form></div>)}
      {items.length < MAX_PITCHES ? (
        <form action={addPitch} className="form"><Back to={back} /><Hidden name="dealId" value={d.id} />
          <label className="f">Type<select name="kind"><option value="deck">Pitch deck</option><option value="video">Video</option></select></label>
          <label className="f">Name<input name="title" required maxLength={40} placeholder="e.g. Seed deck or Product demo" /></label>
          <label className="f full">Link<input name="url" type="url" required placeholder="https://" /></label>
          <p className="note full" style={{ margin: 0 }}>Decks from Google Slides, Google Drive and Canva show on the page. Other links open in a new tab. Videos can be YouTube, Vimeo or Loom. Set sharing to “anyone with the link”, or investors won’t see it.</p>
          <label className="check full"><input type="checkbox" name="nda" defaultChecked /><span>Only show it after an investor signs the NDA</span></label>
          <button className="btn g full" style={{ justifySelf: 'start' }}>Add to deal page</button>
        </form>
      ) : <p className="note" style={{ margin: 0 }}>You can have up to {MAX_PITCHES}. Remove one to add another.</p>}
    </Card>
  );
}
