'use server';
import { homeFor } from '@/lib/nav';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { db, nowIso, PARTNER_TYPES, SELF_SERVE_ROLES, type PartnerType, type Role, type User } from '@/lib/db';
import { currentUser, dummyPasswordHash, endAllSessions, endSession, hashPassword, needsTwoStep, startSession, teamEmails, verifyPassword } from '@/lib/auth';
import { sendEmail, link } from '@/lib/email';
import { consume, find, issue } from '@/lib/onetime';
import { checkCode, hashRecovery, newSecret, recoveryCodes } from '@/lib/totp';
import { open, seal } from '@/lib/integrations/secret';
import { audit } from '@/lib/audit';
import { siteSettings } from '@/lib/admin';
import { clientIp, rateLimited } from '@/lib/security';
import { str } from '@/lib/form';
import { advanceProspect } from '@/lib/pipeline';
import { refCode } from '@/lib/points';

const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const back = (path: string, msg: string) => redirect(`${path}?error=${encodeURIComponent(msg)}`);
const LOGIN_COOKIE = 'dealflo_login';
const pw = (fd: FormData, key = 'password') => (typeof fd.get(key) === 'string' ? String(fd.get(key)) : '');

/** Sends the confirm-your-email link (valid for a week). */
async function sendVerification(u: Pick<User, 'id' | 'email' | 'name'>): Promise<void> {
  const t = await issue(u.id, 'verify', 7 * 24 * 60);
  await sendEmail({ to: u.email, userId: u.id, kind: 'confirm email', subject: 'Confirm your email for Dealflo', lines: [`Hi ${u.name.split(' ')[0]},`, 'Welcome to Dealflo. Please confirm this is your email address.', 'The link works for 7 days.'], button: { label: 'Confirm my email', url: link(`/api/verify?t=${t}`) } });
}

export async function signup(fd: FormData): Promise<void> {
  const ip = clientIp(await headers());
  if (rateLimited(ip, 'signup', 10, 60 * 60_000)) back('/signup', 'Too many attempts. Try again later.');
  if ((await siteSettings()).signupsPaused && !teamEmails().has(str(fd, 'email', 254).toLowerCase())) back('/signup', 'New sign-ups are paused for a short while. Please try again later, or book a call from the homepage.');
  const name = str(fd, 'name', 120), email = str(fd, 'email', 254).toLowerCase(), password = typeof fd.get('password') === 'string' ? String(fd.get('password')) : '';
  const wanted = str(fd, 'role', 20);
  if (name.length < 2) back('/signup', 'Add your name.');
  if (!EMAIL_RE.test(email)) back('/signup', 'Add a valid email.');
  if (password.length < 10 || password.length > 200) back('/signup', 'Use a password of at least 10 characters.');
  if (fd.get('terms') !== 'on') back('/signup', 'Tick the box to accept the terms.');
  const role: Role = teamEmails().has(email) ? 'irm' : (SELF_SERVE_ROLES as readonly string[]).includes(wanted) ? (wanted as Role) : 'investor';
  const org = str(fd, 'org', 160);
  // Joining through a partner firm's page: remember the firm, and whether the client lets it see their investments.
  const pslug = str(fd, 'partner', 60);
  const firm = /^[a-z0-9-]{3,60}$/.test(pslug) ? (await db().list('users', { role: 'partner' })).find((x) => x.partnerSlug === pslug) : undefined;
  const extra: Partial<User> = firm && (role === 'investor' || role === 'founder') ? { partnerId: firm.id, sharePartner: fd.get('sharePartner') === 'on' } : {};
  if (role === 'partner') {
    const type = str(fd, 'partnerType', 40);
    if (!(PARTNER_TYPES as readonly string[]).includes(type)) redirect(`/signup?role=partner&error=${encodeURIComponent('Choose your industry, so we can set up the right tools for your firm.')}`);
    if (org.length < 2) back('/signup', 'Add your firm’s name.');
    const base = (org || name).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'partner';
    const taken = new Set((await db().list('users', { role: 'partner' })).map((x) => x.partnerSlug));
    let slug = base; while (taken.has(slug)) slug = `${base}-${randomUUID().slice(0, 4)}`;
    Object.assign(extra, { partnerType: type as PartnerType, partnerSlug: slug });
  }
  const userId = randomUUID();
  if (!(await db().create('emails', { id: email, userId }))) back('/signup', 'That email already has an account. Log in instead.');
  const ref = str(fd, 'ref', 20);
  const referrer = /^r[a-z0-9]{4,12}$/.test(ref) ? (await db().list('users')).find((x) => refCode(x.id) === ref) : undefined;
  // Where they came from, for the growth numbers: a campaign tag, a partner firm or a referral.
  const utm = str(fd, 'src', 40).toLowerCase().replace(/[^\w .-]/g, '');
  const source = firm ? `Partner: ${firm.org || firm.name}` : referrer ? 'Referral' : utm || undefined;
  await db().put('users', { id: userId, email, name, role, org, passwordHash: await hashPassword(password), createdAt: nowIso(), referredBy: referrer?.id, source, ...extra });
  await advanceProspect(email, 'Signed up', userId);
  await sendVerification({ id: userId, email, name });
  if (role === 'irm') await audit(userId, 'Team account created', userId, email);
  await startSession(userId);
  redirect(role === 'irm' ? '/two-step' : '/dashboard');
}

export async function login(fd: FormData): Promise<void> {
  const ip = clientIp(await headers());
  const email = str(fd, 'email', 254).toLowerCase(), password = typeof fd.get('password') === 'string' ? String(fd.get('password')).slice(0, 200) : '';
  if (rateLimited(ip, 'login', 20, 15 * 60_000) || rateLimited(email, 'login-email', 8, 15 * 60_000)) back('/login', 'Too many attempts. Wait 15 minutes and try again.');
  const idx = EMAIL_RE.test(email) ? await db().get('emails', email) : null;
  const user = idx ? await db().get('users', idx.userId) : null;
  // Same work whether or not the account exists, so timing doesn't reveal who has one.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()));
  if (!user || !ok) back('/login', 'Email or password is wrong.');
  if (user!.suspended) back('/login', 'This account is suspended. Contact the Dealflo team.');
  // Two-step login: the password was right, now ask for the code from their authenticator app.
  if (user!.totp?.enabledAt) {
    const t = await issue(user!.id, 'login', 10);
    (await cookies()).set(LOGIN_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 600 });
    redirect('/login/code');
  }
  await finishLogin(user!);
}

async function finishLogin(user: User): Promise<never> {
  await db().patch('users', user.id, { lastLoginAt: nowIso() });
  if (user.role === 'irm') await audit(user.id, 'Team sign-in', user.id, user.totp?.enabledAt ? 'with two-step code' : 'password only');
  await startSession(user.id);
  redirect(user.role === 'irm' && !user.totp?.enabledAt ? '/two-step' : homeFor(user));
}

/** Second login step: a code from the authenticator app, or one of the recovery codes. */
export async function loginCode(fd: FormData): Promise<void> {
  const jar = await cookies();
  const token = jar.get(LOGIN_COOKIE)?.value;
  const t = await find(token, 'login');
  if (!t) back('/login', 'That took too long. Log in again.');
  if (t!.attempts >= 5) { await consume(token, 'login'); jar.set(LOGIN_COOKIE, '', { path: '/', maxAge: 0 }); back('/login', 'Too many wrong codes. Log in again.'); }
  await db().patch('onetime', t!.id, { attempts: t!.attempts + 1 });
  const user = await db().get('users', t!.userId);
  if (!user?.totp?.enabledAt || user.suspended) back('/login', 'Log in again.');
  const code = str(fd, 'code', 20);
  const step = checkCode(open(user!.totp!.secret), code, user!.totp!.lastStep ?? -1);
  if (step !== null) await db().patch('users', user!.id, { totp: { ...user!.totp!, lastStep: step } });
  else {
    const h = hashRecovery(code);
    if (!/^[a-z0-9]{4}-?[a-z0-9]{4}$/i.test(code) || !user!.totp!.recovery.includes(h)) back('/login/code', 'That code didn’t work. Check your authenticator app and try again.');
    await db().patch('users', user!.id, { totp: { ...user!.totp!, recovery: user!.totp!.recovery.filter((x) => x !== h) } });
    await audit(user!.id, 'Used a recovery code', user!.id, `${user!.totp!.recovery.length - 1} left`);
  }
  await consume(token, 'login');
  jar.set(LOGIN_COOKIE, '', { path: '/', maxAge: 0 });
  await finishLogin(user!);
}

/* ---------------- forgotten password ---------------- */
export async function forgot(fd: FormData): Promise<void> {
  const ip = clientIp(await headers());
  const email = str(fd, 'email', 254).toLowerCase();
  if (rateLimited(ip, 'forgot', 10, 60 * 60_000) || rateLimited(email, 'forgot-email', 3, 60 * 60_000)) back('/forgot', 'Too many requests. Try again in an hour.');
  if (!EMAIL_RE.test(email)) back('/forgot', 'Add the email you signed up with.');
  const idx = await db().get('emails', email);
  const u = idx ? await db().get('users', idx.userId) : null;
  if (u && !u.suspended) {
    const t = await issue(u.id, 'reset', 60);
    await sendEmail({ to: u.email, userId: u.id, kind: 'password reset', subject: 'Reset your Dealflo password', lines: [`Hi ${u.name.split(' ')[0]},`, 'Someone asked to reset the password for this Dealflo account. If it was you, use the button below. It works once, for the next hour.', 'If it wasn’t you, ignore this email: your password stays the same.'], button: { label: 'Choose a new password', url: link(`/reset?t=${t}`) } });
  }
  // The same answer either way, so this page can't be used to find out who has an account.
  redirect(`/forgot?ok=${encodeURIComponent('If that email has an account, we’ve sent a link to reset the password. Check your inbox.')}`);
}

export async function resetPassword(fd: FormData): Promise<void> {
  const token = str(fd, 't', 100), password = pw(fd);
  const t = await find(token, 'reset');
  if (!t) back('/forgot', 'That link has expired or was already used. Ask for a new one.');
  if (password.length < 10 || password.length > 200) redirect(`/reset?t=${encodeURIComponent(token)}&error=${encodeURIComponent('Use a password of at least 10 characters.')}`);
  if (password !== pw(fd, 'again')) redirect(`/reset?t=${encodeURIComponent(token)}&error=${encodeURIComponent('The two passwords don’t match.')}`);
  const userId = await consume(token, 'reset');
  const u = userId ? await db().get('users', userId) : null;
  if (!u) back('/forgot', 'That link has expired or was already used. Ask for a new one.');
  // Proving you own the inbox also confirms the email.
  await db().patch('users', u!.id, { passwordHash: await hashPassword(password), passwordChangedAt: nowIso(), emailVerifiedAt: u!.emailVerifiedAt ?? nowIso() });
  await endAllSessions(u!.id);
  await audit(u!.id, 'Password reset by email', u!.id);
  await sendEmail({ to: u!.email, userId: u!.id, kind: 'password changed', subject: 'Your Dealflo password was changed', lines: [`Hi ${u!.name.split(' ')[0]},`, 'Your password was just changed and you’ve been signed out everywhere.', 'If you didn’t do this, reply to this email or contact the Dealflo team straight away.'] });
  redirect(`/login?ok=${encodeURIComponent('Password changed. Log in with your new password.')}`);
}

/** Change password while signed in: needs the current one. Signs out other devices. */
export async function changePassword(fd: FormData): Promise<void> {
  const u = await me();
  const to = (k: 'ok' | 'error', m: string) => redirect(`/profile?${k}=${encodeURIComponent(m)}`);
  if (rateLimited(u.id, 'change-password', 5, 15 * 60_000)) to('error', 'Too many attempts. Wait 15 minutes.');
  if (!(await verifyPassword(pw(fd, 'current').slice(0, 200), u.passwordHash))) to('error', 'Your current password isn’t right.');
  const next = pw(fd);
  if (next.length < 10 || next.length > 200) to('error', 'Use a new password of at least 10 characters.');
  if (next !== pw(fd, 'again')) to('error', 'The two new passwords don’t match.');
  await db().patch('users', u.id, { passwordHash: await hashPassword(next), passwordChangedAt: nowIso() });
  await endAllSessions(u.id);
  await startSession(u.id);
  await audit(u.id, 'Changed password', u.id);
  await sendEmail({ to: u.email, userId: u.id, kind: 'password changed', subject: 'Your Dealflo password was changed', lines: [`Hi ${u.name.split(' ')[0]},`, 'Your password was just changed, and other devices were signed out.', 'If you didn’t do this, reset your password and contact the Dealflo team straight away.'] });
  to('ok', 'Password changed. Other devices are signed out.');
}

/* ---------------- two-step login set-up (any member; required for the team) ---------------- */
async function me(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect('/login');
  return (await db().get('users', u!.id))!;
}
export async function startTwoStep(): Promise<void> {
  const u = await me();
  if (u.totp?.enabledAt) redirect('/two-step');
  let secret: string;
  try { secret = seal(newSecret()); } catch { back('/two-step', 'Two-step login needs INTEGRATION_KEY set on the server. Ask your developer.'); }
  await db().patch('users', u.id, { totp: { secret: secret!, recovery: [] } });
  redirect('/two-step');
}
export async function confirmTwoStep(fd: FormData): Promise<void> {
  const u = await me();
  if (!u.totp || u.totp.enabledAt) redirect('/two-step');
  const step = checkCode(open(u.totp!.secret), str(fd, 'code', 20));
  if (step === null) back('/two-step', 'That code didn’t work. Type the 6 digits your app shows right now.');
  const { codes, hashes } = recoveryCodes();
  await db().patch('users', u.id, { totp: { secret: u.totp!.secret, enabledAt: nowIso(), lastStep: step!, recovery: hashes, show: seal(codes.join(' ')) } });
  await audit(u.id, 'Two-step login turned on', u.id);
  await sendEmail({ to: u.email, userId: u.id, kind: 'two-step on', subject: 'Two-step login is on for your Dealflo account', lines: [`Hi ${u.name.split(' ')[0]},`, 'From now on you’ll need a code from your authenticator app when you log in.', 'If this wasn’t you, contact the Dealflo team straight away.'] });
  redirect('/two-step');
}
/** After they've saved the recovery codes, stop showing them. */
export async function savedCodes(): Promise<void> {
  const u = await me();
  if (u.totp?.show) await db().patch('users', u.id, { totp: { ...u.totp, show: undefined } });
  redirect(needsTwoStep({ ...u, totp: u.totp }) ? '/two-step' : '/dashboard');
}
export async function newRecoveryCodes(fd: FormData): Promise<void> {
  const u = await me();
  if (!u.totp?.enabledAt) redirect('/two-step');
  if (checkCode(open(u.totp!.secret), str(fd, 'code', 20), u.totp!.lastStep ?? -1) === null) back('/two-step', 'That code didn’t work.');
  const { codes, hashes } = recoveryCodes();
  await db().patch('users', u.id, { totp: { ...u.totp!, recovery: hashes, show: seal(codes.join(' ')) } });
  await audit(u.id, 'New recovery codes made', u.id);
  redirect('/two-step');
}
export async function turnOffTwoStep(fd: FormData): Promise<void> {
  const u = await me();
  if (!u.totp?.enabledAt) redirect('/two-step');
  if (u.role === 'irm') back('/two-step', 'Team accounts must keep two-step login on.');
  if (checkCode(open(u.totp!.secret), str(fd, 'code', 20), u.totp!.lastStep ?? -1) === null) back('/two-step', 'That code didn’t work.');
  await db().patch('users', u.id, { totp: undefined });
  await audit(u.id, 'Two-step login turned off', u.id);
  redirect(`/two-step?ok=${encodeURIComponent('Two-step login is off.')}`);
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/login');
}
