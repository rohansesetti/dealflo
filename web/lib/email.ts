import 'server-only';
// Sends email through Resend (RESEND_API_KEY). Without a key nothing is sent: the attempt is still logged,
// and in development the message is printed so links can be tested. The log never keeps the body.
import { randomUUID } from 'node:crypto';
import { db, nowIso, type EmailTopic } from './db';
import { siteUrl } from './integrations/secret';

export interface Mail { to: string; userId?: string; kind: string; subject: string; lines: string[]; button?: { label: string; url: string }; footer?: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

export function render(m: Mail): { html: string; text: string } {
  const foot = m.footer ?? 'You’re getting this because you have a Dealflo account.';
  const text = [...m.lines, ...(m.button ? ['', `${m.button.label}: ${m.button.url}`] : []), '', '—', 'Dealflo', foot].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#F4F6F9;font-family:Helvetica,Arial,sans-serif;color:#0A1628">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border:1px solid #E3E8EF;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 20px;font-weight:700;font-size:18px"><span style="color:#C9A227">&#9670;</span> Dealflo</p>
${m.lines.map((l) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55">${esc(l)}</p>`).join('')}
${m.button ? `<p style="margin:22px 0 8px"><a href="${esc(m.button.url)}" style="display:inline-block;background:#0A1628;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600;font-size:15px">${esc(m.button.label)}</a></p><p style="margin:0;font-size:12px;color:#5B6676;word-break:break-all">Or paste this link: ${esc(m.button.url)}</p>` : ''}
</td></tr></table><p style="font-size:12px;color:#5B6676;max-width:520px">${esc(foot)}</p></td></tr></table></body></html>`;
  return { html, text };
}

/** Sends one email and logs the attempt. Never throws: a failed email must not break the page. */
export async function sendEmail(m: Mail): Promise<'sent' | 'failed' | 'not sent'> {
  const { html, text } = render(m);
  let status: 'sent' | 'failed' | 'not sent' = 'not sent', error: string | undefined;
  const key = process.env.RESEND_API_KEY;
  if (key) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Dealflo <hello@dealflo.uk>', to: [m.to], subject: m.subject, html, text, reply_to: process.env.EMAIL_REPLY_TO || undefined }),
      });
      if (res.ok) status = 'sent'; else { status = 'failed'; error = `Resend ${res.status}: ${(await res.text()).slice(0, 200)}`; }
    } catch (e) { status = 'failed'; error = e instanceof Error ? e.message.slice(0, 200) : 'Network error'; }
  } else if (process.env.NODE_ENV !== 'production' || process.env.DEALFLO_DEMO === '1') {
    (globalThis as { __mail?: unknown[] }).__mail?.push({ to: m.to, kind: m.kind, subject: m.subject, text });
    if (!(globalThis as { __mail?: unknown[] }).__mail) console.info(`[email not sent: no RESEND_API_KEY] to ${m.to}: ${m.subject}\n${text}`);
  }
  try { await db().put('outbox', { id: randomUUID(), to: m.to, userId: m.userId, kind: m.kind, subject: m.subject, status, error, createdAt: nowIso() }); } catch { /* logging must not break sending */ }
  return status;
}

/** Emails members about something they can turn off, skipping anyone who has, or who can't sign in. */
export async function tell(userIds: string[], topic: EmailTopic, m: Omit<Mail, 'to' | 'userId' | 'footer'>): Promise<number> {
  const people = (await Promise.all([...new Set(userIds)].map((id) => db().get('users', id)))).filter((u) => u && !u.suspended && u.emailVerifiedAt && !u.emailOff?.includes(topic));
  for (let i = 0; i < people.length; i += 5)
    await Promise.all(people.slice(i, i + 5).map((u) => sendEmail({ ...m, to: u!.email, userId: u!.id, lines: [`Hi ${u!.name.split(' ')[0]},`, ...m.lines], footer: `You can choose which emails you get on your profile: ${link('/profile#emails')}` })));
  return people.length;
}

export const link = (path: string) => siteUrl() + path;
