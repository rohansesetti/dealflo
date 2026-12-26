'use server';
// Admin-only changes: site switches, member access and security, errors. Every one is written to the activity log.
import { db, nowIso } from '@/lib/db';
import { redirect } from 'next/navigation';
import { act, must } from '@/lib/act';
import { FormError, id, oneOf, str } from '@/lib/form';
import { isAdmin } from '@/lib/admin';
import { audit } from '@/lib/audit';
import { endAllSessions } from '@/lib/auth';
import { issue } from '@/lib/onetime';
import { sendEmail, link } from '@/lib/email';
import { runNudges } from '@/lib/nudges';

const admin = (h: Parameters<typeof act>[1]) => act(['irm'], h, isAdmin);

export const saveSettings = admin(async (fd, u) => {
  const banner = str(fd, 'banner', 240);
  const s = { id: 'site', banner: banner || undefined, bannerTone: oneOf(fd, 'bannerTone', ['info', 'warn'] as const, 'info'), signupsPaused: fd.get('signupsPaused') === 'on', updatedBy: u.id, updatedAt: nowIso() };
  const old = await db().get('settings', 'site');
  await db().put('settings', s);
  await audit(u.id, 'Changed site settings', undefined, [banner !== (old?.banner ?? '') ? (banner ? `banner: “${banner}”` : 'banner removed') : '', !!old?.signupsPaused !== s.signupsPaused ? (s.signupsPaused ? 'sign-ups paused' : 'sign-ups reopened') : ''].filter(Boolean).join('; ') || 'no change');
  return 'Site settings saved.';
});

export const resolveErrors = admin(async (fd, u) => {
  const which = str(fd, 'id', 40);
  const rows = which === 'all' ? await db().list('errors', { resolved: false }) : [must(await db().get('errors', which))];
  for (const r of rows) await db().patch('errors', r.id, { resolved: true });
  await audit(u.id, 'Marked errors as fixed', undefined, `${rows.length} error${rows.length === 1 ? '' : 's'}`);
  return rows.length === 1 ? 'Marked as fixed. You’ll be emailed if it happens again.' : `${rows.length} errors marked as fixed.`;
});

/** Access and security for one member. */
export const adminUser = admin(async (fd, u) => {
  const t = must(await db().get('users', id(fd)));
  const what = oneOf(fd, 'do', ['confirm-link', 'reset-link', 'sign-out', 'reset-two-step', 'mark-confirmed', 'suspend', 'restore'] as const);
  if (t.id === u.id && ['sign-out', 'reset-two-step', 'suspend'].includes(what)) throw new FormError('Do that from your own account settings, or ask another admin.');
  const first = t.name.split(' ')[0];
  switch (what) {
    case 'confirm-link': {
      const tok = await issue(t.id, 'verify', 7 * 24 * 60);
      await sendEmail({ to: t.email, userId: t.id, kind: 'confirm email', subject: 'Confirm your email for Dealflo', lines: [`Hi ${first},`, 'Please confirm this is your email address. The link works for 7 days.'], button: { label: 'Confirm my email', url: link(`/api/verify?t=${tok}`) } });
      await audit(u.id, 'Sent a confirm-email link', t.id, t.email); return `Confirm-email link sent to ${t.email}.`;
    }
    case 'reset-link': {
      const tok = await issue(t.id, 'reset', 60);
      await sendEmail({ to: t.email, userId: t.id, kind: 'password reset', subject: 'Reset your Dealflo password', lines: [`Hi ${first},`, 'The Dealflo team sent you this link to choose a new password. It works once, for the next hour.'], button: { label: 'Choose a new password', url: link(`/reset?t=${tok}`) } });
      await audit(u.id, 'Sent a password reset link', t.id, t.email); return `Password reset link sent to ${t.email}. It works for an hour.`;
    }
    case 'sign-out': await endAllSessions(t.id); await audit(u.id, 'Signed a member out everywhere', t.id, t.email); return `${t.name} is signed out on every device.`;
    case 'reset-two-step': {
      if (!t.totp) return `${t.name} doesn’t use two-step login.`;
      await db().patch('users', t.id, { totp: undefined }); await endAllSessions(t.id);
      await sendEmail({ to: t.email, userId: t.id, kind: 'two-step reset', subject: 'Two-step login was reset on your Dealflo account', lines: [`Hi ${first},`, `${u.name} reset two-step login on your account, so you can set it up again on a new phone. You’ve been signed out.`, 'If you didn’t ask for this, contact the team straight away.'] });
      await audit(u.id, 'Reset two-step login', t.id, t.email); return `Two-step login reset for ${t.name}. They’ll set it up again when they next log in.`;
    }
    case 'mark-confirmed': await db().patch('users', t.id, { emailVerifiedAt: t.emailVerifiedAt ?? nowIso() }); await audit(u.id, 'Marked an email as confirmed', t.id, t.email); return 'Email marked as confirmed.';
    case 'suspend': if (t.role === 'irm') throw new FormError('Team accounts are managed with TEAM_EMAILS.'); await db().patch('users', t.id, { suspended: true }); await endAllSessions(t.id); await audit(u.id, 'Suspended a member', t.id, t.email); return `${t.name} is suspended and signed out.`;
    case 'restore': await db().patch('users', t.id, { suspended: false }); await audit(u.id, 'Restored a member', t.id, t.email); return `${t.name} can sign in again.`;
  }
});

/** Runs the reminder emails now (the same job the schedule runs). */
export const runRemindersNow = admin(async (_fd, u) => {
  const r = await runNudges();
  await audit(u.id, 'Ran reminder emails', undefined, JSON.stringify(r));
  const n = (r.cooled ?? 0) + (r.setup ?? 0) + (r.verify ?? 0);
  return `${n} reminder${n === 1 ? '' : 's'} sent${r.digest ? ', plus the daily summary' : ''}.`;
});

/** Opening a member conversation needs a reason, which goes in the activity log. The page then shows it for 15 minutes. */
export const reviewConversation = admin(async (fd, u) => {
  const pair = str(fd, 'pair', 170);
  if (!/^[\w-]{1,80}~[\w-]{1,80}$/.test(pair) || !(await db().get('threads', pair))) throw new FormError('That conversation wasn’t found.');
  const reason = str(fd, 'reason', 300, true);
  if (reason.length < 10) throw new FormError('Give a reason of at least a few words, for example the complaint or check it relates to.');
  await audit(u.id, 'Opened a member conversation', pair, reason);
  redirect(`/admin/messages?pair=${encodeURIComponent(pair)}`);
});
