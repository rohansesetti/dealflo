import { tell, link } from './email';
import 'server-only';
// Server-side hooks that keep alerts and the outreach pipeline up to date as things happen elsewhere.
import { createHash } from 'node:crypto';
import { db, nowIso, PROSPECT_STAGES, type Deal, type DealRequest, type ProspectStage } from './db';
import { requestFit } from './requests';

/** Prospect ids come from the email, so the same person is never imported twice. */
export const prospectId = (email: string) => 'p_' + createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32);

const rank = (s: ProspectStage) => (s === 'Not now' ? -1 : PROSPECT_STAGES.indexOf(s));

/** Moves a prospect forward (never back) when they book a call, sign up or invest. Does nothing if they aren't a prospect. */
export async function advanceProspect(email: string, stage: ProspectStage, userId?: string): Promise<void> {
  const p = await db().get('prospects', prospectId(email));
  if (!p) return;
  const fields: Record<string, unknown> = {};
  if (rank(stage) > rank(p.stage)) Object.assign(fields, { stage, lastTouch: nowIso() });
  if (userId && !p.userId) fields.userId = userId;
  if (Object.keys(fields).length) await db().patch('prospects', p.id, fields);
}

/** Raises an alert for every active request a newly open deal fits. Safe to call repeatedly: one alert per request and deal. */
export async function alertMatches(d: Deal): Promise<number> {
  let n = 0;
  const who: string[] = [];
  for (const r of await db().list('requests', { active: true })) {
    if (r.userId === d.founderId || !requestFit(r, d).fits) continue;
    if (await db().create('alerts', { id: `${r.id}_${d.id}`, userId: r.userId, requestId: r.id, dealId: d.id, read: false, createdAt: nowIso() })) { n++; who.push(r.userId); }
  }
  // No company name or terms: an email like that would be a promotion, and some people haven't finished their checks.
  if (who.length) await tell(who, 'deals', { kind: 'new match', subject: 'A new deal fits what you’re looking for', lines: ['We’ve listed a deal that matches one of your saved requests. Log in to see it.'], button: { label: 'See your matches', url: link('/requests') } });
  return n;
}

/** Deals that already fit when a request is saved are shown on the page, so they're stored as seen, not as new alerts. */
export async function markCurrentSeen(r: DealRequest): Promise<number> {
  let n = 0;
  for (const d of await db().list('deals')) {
    if (!requestFit(r, d).fits) continue;
    n++;
    await db().create('alerts', { id: `${r.id}_${d.id}`, userId: r.userId, requestId: r.id, dealId: d.id, read: true, createdAt: nowIso() });
  }
  return n;
}
