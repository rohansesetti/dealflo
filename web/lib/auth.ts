import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { db, nowIso, type PublicUser, type Role, type User } from './db';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SESSION_COOKIE = 'dealflo_session';
const SESSION_DAYS = 30;

/** scrypt with a random salt; stored as scrypt$<salt>$<hash>. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password.normalize('NFKC'), salt, 64, SCRYPT);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, s, h] = stored.split('$');
  if (kind !== 'scrypt' || !s || !h) return false;
  const want = Buffer.from(h, 'base64');
  const got = await scrypt(password.normalize('NFKC'), Buffer.from(s, 'base64'), want.length, SCRYPT);
  return got.length === want.length && timingSafeEqual(got, want);
}
/** Used to keep login timing the same whether or not the email exists. */
let dummyHash: Promise<string> | null = null;
export const dummyPasswordHash = () => (dummyHash ??= hashPassword('not-a-real-password-' + randomBytes(8).toString('hex')));

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db().put('sessions', { id: sha(token), userId, expiresAt: expires.toISOString() });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires });
}
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db().remove('sessions', sha(token));
  jar.delete(SESSION_COOKIE);
}

export const publicUser = (u: User): PublicUser => {
  const { passwordHash: _omit, ...rest } = u;
  // Accounting-software tokens never leave the server code that needs them (lib/integrations/ledger reads the stored user).
  // Two-step secrets and recovery hashes stay on the server too.
  const out: PublicUser = rest.ledger ? { ...rest, ledger: { ...rest.ledger, token: '' } } : rest;
  return out.totp ? { ...out, totp: { secret: '', recovery: [], enabledAt: out.totp.enabledAt, show: out.totp.show ? 'yes' : undefined } } : out;
};

/** The signed-in member for this request, or null. Cached per request. */
export const currentUser = cache(async (): Promise<PublicUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db().get('sessions', sha(token));
  if (!s) return null;
  if (s.expiresAt < nowIso()) {
    await db().remove('sessions', s.id);
    return null;
  }
  const u = await db().get('users', s.userId);
  return u && !u.suspended ? publicUser(u) : null;
});

/** Team accounts must use two-step login, unless TEAM_TWO_STEP=off (only for local testing). */
export const teamTwoStepRequired = () => process.env.TEAM_TWO_STEP !== 'off';
/** A team account that hasn't set up two-step login yet can only reach the setup page. */
export const needsTwoStep = (u: PublicUser) => u.role === 'irm' && teamTwoStepRequired() && !u.totp?.enabledAt;

/** Sends visitors to log in, and members without the right role to their dashboard. */
export async function requireUser(roles?: readonly Role[]): Promise<PublicUser> {
  const u = await currentUser();
  if (!u) redirect('/login');
  if (needsTwoStep(u)) redirect('/two-step');
  if (roles && !roles.includes(u.role)) redirect('/dashboard');
  return u;
}

/** Signs a member out everywhere (after a password change, suspension or a security reset). */
export async function endAllSessions(userId: string): Promise<void> {
  for (const s of await db().list('sessions', { userId })) await db().remove('sessions', s.id);
}

export function teamEmails(): Set<string> {
  return new Set((process.env.TEAM_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
}
