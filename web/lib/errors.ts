import 'server-only';
// Server errors, grouped so one bug is one row. Admins get an email the first time an error appears,
// and again if it comes back after being marked fixed (at most once an hour per error).
import { createHash } from 'node:crypto';
import { db, nowIso } from './db';
import { sendEmail, link } from './email';
import { adminEmails } from './admin';

export const fingerprint = (message: string, path: string) => createHash('sha256').update(message.slice(0, 300) + '|' + path).digest('hex').slice(0, 24);
/** Page paths with ids folded, so /deals/123 and /deals/456 count as one page. */
export const pagePath = (p: string) => (p.split('?')[0] || '/').slice(0, 120).replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '/:id').replace(/\/(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}/g, '/:id');

export async function recordError(e: { message: string; path: string; kind: string; digest?: string }): Promise<void> {
  try {
    const path = pagePath(e.path), message = e.message.replace(/\s+/g, ' ').slice(0, 500) || 'Unknown error';
    const id = fingerprint(message, path), now = nowIso();
    const old = await db().get('errors', id);
    const row = old ? { ...old, count: old.count + 1, lastAt: now, digest: e.digest ?? old.digest, resolved: false } : { id, message, path, kind: e.kind, digest: e.digest, count: 1, firstAt: now, lastAt: now, resolved: false };
    const alert = (!old || old.resolved) && (!old?.alerted || Date.now() - new Date(old.alerted).getTime() > 3600_000);
    if (alert) row.alerted = now;
    await db().put('errors', row);
    if (alert) {
      const team = (await db().list('users', { role: 'irm' })).filter((u) => { const a = adminEmails(); return a.size === 0 || a.has(u.email); });
      for (const u of team) await sendEmail({ to: u.email, userId: u.id, kind: 'error alert', subject: `Site error on ${path}`, lines: [`A new error happened on ${path}${old ? ' again, after it was marked fixed' : ''}:`, message, 'You’ll only get one email for this error until it’s marked fixed.'], button: { label: 'Open site health', url: link('/admin/health') }, footer: 'Sent to Dealflo admins.' });
    }
  } catch { /* never let error logging cause another error */ }
}
