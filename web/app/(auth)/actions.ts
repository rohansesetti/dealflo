'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { db, nowIso, SELF_SERVE_ROLES, type Role } from '@/lib/db';
import { dummyPasswordHash, endSession, hashPassword, startSession, teamEmails, verifyPassword } from '@/lib/auth';
import { clientIp, rateLimited } from '@/lib/security';
import { str } from '@/lib/form';
import { advanceProspect } from '@/lib/pipeline';
import { refCode } from '@/lib/points';

const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const back = (path: string, msg: string) => redirect(`${path}?error=${encodeURIComponent(msg)}`);

export async function signup(fd: FormData): Promise<void> {
  const ip = clientIp(await headers());
  if (rateLimited(ip, 'signup', 10, 60 * 60_000)) back('/signup', 'Too many attempts. Try again later.');
  const name = str(fd, 'name', 120), email = str(fd, 'email', 254).toLowerCase(), password = typeof fd.get('password') === 'string' ? String(fd.get('password')) : '';
  const wanted = str(fd, 'role', 20);
  if (name.length < 2) back('/signup', 'Add your name.');
  if (!EMAIL_RE.test(email)) back('/signup', 'Add a valid email.');
  if (password.length < 10 || password.length > 200) back('/signup', 'Use a password of at least 10 characters.');
  if (fd.get('terms') !== 'on') back('/signup', 'Tick the box to accept the terms.');
  const role: Role = teamEmails().has(email) ? 'irm' : (SELF_SERVE_ROLES as readonly string[]).includes(wanted) ? (wanted as Role) : 'investor';
  const userId = randomUUID();
  if (!(await db().create('emails', { id: email, userId }))) back('/signup', 'That email already has an account. Log in instead.');
  const ref = str(fd, 'ref', 20);
  const referrer = /^r[a-z0-9]{4,12}$/.test(ref) ? (await db().list('users')).find((x) => refCode(x.id) === ref) : undefined;
  await db().put('users', { id: userId, email, name, role, org: str(fd, 'org', 160), passwordHash: await hashPassword(password), createdAt: nowIso(), referredBy: referrer?.id });
  await advanceProspect(email, 'Signed up', userId);
  await startSession(userId);
  redirect('/dashboard');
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
  await startSession(user!.id);
  redirect('/dashboard');
}

export async function logout(): Promise<void> {
  await endSession();
  redirect('/login');
}
