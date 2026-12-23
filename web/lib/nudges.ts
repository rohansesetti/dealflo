import 'server-only';
// Reminder emails, run by the scheduled job (app/api/cron). Each goes to a member once.
import { db, nowIso, type User } from './db';
import { sendEmail, link } from './email';
import { COOLING_MS, onboarded } from './onboarding';
import { adminEmails } from './admin';
import { isOpenTicket, overdue, ticketStatus } from './tickets';

const H = 3600_000;
async function once(u: User, key: string, send: () => Promise<unknown>): Promise<boolean> {
  if (u.nudges?.[key] || u.suspended) return false;
  await send();
  // Keep the in-memory copy in step, so a second reminder in the same run doesn't overwrite the first.
  u.nudges = { ...(u.nudges ?? {}), [key]: nowIso() };
  await db().patch('users', u.id, { nudges: u.nudges });
  return true;
}

export async function runNudges(now = Date.now()): Promise<Record<string, number>> {
  const out: Record<string, number> = { cooled: 0, setup: 0, verify: 0, digest: 0 };
  const users = await db().list('users');
  for (const u of users) {
    const age = now - new Date(u.createdAt).getTime();
    // The 24 hours are up: bring them back to confirm and see deals.
    if (u.role === 'investor' && u.offerRequestedAt && !u.offerConfirmedAt && now - new Date(u.offerRequestedAt).getTime() >= COOLING_MS)
      if (await once(u, 'cooled', () => sendEmail({ to: u.email, userId: u.id, kind: 'cooling-off over', subject: 'You can now see live deals on Dealflo', lines: [`Hi ${u.name.split(' ')[0]},`, 'Your 24 hours are up. Confirm you still want to see investments and the live deals open straight away.'], button: { label: 'See live deals', url: link('/onboarding') } }))) out.cooled!++;
    // Signed up two days ago and still not set up to invest (once, within the first two weeks).
    if (u.role === 'investor' && !onboarded(u) && !u.offerRequestedAt && age > 48 * H && age < 14 * 24 * H)
      if (await once(u, 'setup', () => sendEmail({ to: u.email, userId: u.id, kind: 'finish setting up', subject: 'Finish setting up to see Dealflo deals', lines: [`Hi ${u.name.split(' ')[0]},`, 'UK rules ask for four short steps before we can show you a deal: your investor status, an ID check, a short quiz and a 24-hour wait. Most people finish in about ten minutes.'], button: { label: 'Get set up', url: link('/onboarding') } }))) out.setup!++;
    // Hasn't confirmed their email after a day (one reminder).
    if (!u.emailVerifiedAt && age > 24 * H && age < 14 * 24 * H)
      if (await once(u, 'verify', async () => { const { issue } = await import('./onetime'); const t = await issue(u.id, 'verify', 7 * 24 * 60); return sendEmail({ to: u.email, userId: u.id, kind: 'confirm email', subject: 'Confirm your email for Dealflo', lines: [`Hi ${u.name.split(' ')[0]},`, 'Please confirm this is your email address, so we can reach you about your account and investments.'], button: { label: 'Confirm my email', url: link(`/api/verify?t=${t}`) } }); })) out.verify!++;
  }
  // Morning summary for the team, once a day after 8am UK-ish (UTC).
  const day = new Date(now).toISOString().slice(0, 10);
  if (new Date(now).getUTCHours() >= 8 && !(await db().list('outbox', { kind: 'daily summary' })).some((m) => m.createdAt.startsWith(day))) {
    const [tickets, errors] = await Promise.all([db().list('tickets'), db().list('errors', { resolved: false })]);
    const open = tickets.filter(isOpenTicket), late = open.filter((t) => overdue(t, now)), fresh = open.filter((t) => ticketStatus(t) === 'New');
    const since = new Date(now - 24 * H).toISOString();
    const joined = users.filter((u) => u.createdAt >= since).length;
    const a = adminEmails();
    for (const t of users.filter((x) => x.role === 'irm' && !x.suspended && (a.size === 0 || a.has(x.email))))
      await sendEmail({ to: t.email, userId: t.id, kind: 'daily summary', subject: `Dealflo today: ${fresh.length} new request${fresh.length === 1 ? '' : 's'}, ${late.length} overdue`, lines: [`In the last 24 hours ${joined} ${joined === 1 ? 'person' : 'people'} joined.`, `Requests: ${open.length} open, ${fresh.length} not picked up, ${late.length} past their reply-by time.`, `Site errors needing a look: ${errors.length}.`], button: { label: 'Open the admin portal', url: link('/admin') }, footer: 'Sent to Dealflo admins each morning.' });
    out.digest = 1;
  }
  return out;
}
