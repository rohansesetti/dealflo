import { DEAL_STATUSES, RELIEFS, SECTORS, STAGES, type Deal, type Role } from '@/lib/db/types';
import { Back, Hidden } from './ui';
import { saveDeal } from '@/app/(platform)/actions';

/** Create or edit a deal. Founders can save a draft or submit for review; the team can set any status. */
export function DealForm({ d, role, back }: { d?: Deal; role: Role; back: string }) {
  const statuses = role === 'irm' ? DEAL_STATUSES : (['draft', 'review'] as const);
  return (
    <form action={saveDeal} className="form"><Back to={back} />{d && <Hidden name="id" value={d.id} />}
      <label className="f">Company<input name="company" required maxLength={120} defaultValue={d?.company} /></label>
      <label className="f">One-line description<input name="tagline" maxLength={200} defaultValue={d?.tagline} /></label>
      <label className="f">Sector<select name="sector" defaultValue={d?.sector ?? SECTORS[0]}>{SECTORS.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="f">Stage<select name="stage" defaultValue={d?.stage ?? 'Seed'}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="f">Location<input name="location" maxLength={80} defaultValue={d?.location ?? 'UK'} /></label>
      <label className="f">Tax relief<select name="relief" defaultValue={d?.relief ?? 'None'}>{RELIEFS.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="f">Raising (£)<input name="round" type="number" min={0} required defaultValue={d?.round || ''} /></label>
      <label className="f">Valuation (£)<input name="valuation" type="number" min={0} defaultValue={d?.valuation || ''} /></label>
      <label className="f">Minimum ticket (£)<input name="minTicket" type="number" min={0} defaultValue={d?.minTicket || ''} /></label>
      <label className="f">Minimum close (£)<input name="minClose" type="number" min={0} defaultValue={d?.minClose || ''} /></label>
      <label className="f">Instrument<input name="instrument" maxLength={60} defaultValue={d?.instrument ?? 'Equity'} /></label>
      <label className="f">Round closes<input name="closes" type="date" defaultValue={d?.closes} /></label>
      <label className="f">Committed outside Dealflo (£)<input name="preCommitted" type="number" min={0} defaultValue={d?.preCommitted || ''} /></label>
      <label className="f">Contact<input name="contactName" maxLength={120} defaultValue={d?.contactName} /></label>
      <label className="f">Website<input name="website" type="url" placeholder="https://" defaultValue={d?.website} /></label>
      <label className="f full">Overview<textarea name="teaser" rows={6} maxLength={4000} defaultValue={d?.teaser} /></label>
      <label className="f full">Highlights (one per line)<textarea name="highlights" rows={5} defaultValue={d?.highlights.join('\n')} /></label>
      <label className="f full">Risks (one per line)<textarea name="risks" rows={3} defaultValue={d?.risks.join('\n')} /></label>
      <label className="f">Status<select name="status" defaultValue={d?.status ?? 'draft'}>{statuses.map((s) => <option key={s} value={s}>{s === 'review' ? 'Submit for review' : s[0]!.toUpperCase() + s.slice(1)}</option>)}</select></label>
      <button className="btn g full" style={{ justifySelf: 'start' }}>{d ? 'Save changes' : 'Create deal'}</button>
    </form>
  );
}
