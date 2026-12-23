import 'server-only';
// One-time tokens for email links and the second login step. Only a hash is stored.
import { randomBytes, createHash } from 'node:crypto';
import { db, nowIso, type OneTime } from './db';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function issue(userId: string, kind: OneTime['kind'], minutes: number): Promise<string> {
  // A new link replaces any earlier one of the same kind.
  for (const t of await db().list('onetime', { userId, kind })) await db().remove('onetime', t.id);
  const token = randomBytes(32).toString('base64url');
  await db().put('onetime', { id: sha(token), userId, kind, expiresAt: new Date(Date.now() + minutes * 60_000).toISOString(), attempts: 0, createdAt: nowIso() });
  return token;
}
/** The live token row, or null if it is unknown, expired or the wrong kind. Doesn't use it up. */
export async function find(token: unknown, kind: OneTime['kind']): Promise<OneTime | null> {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
  const t = await db().get('onetime', sha(token));
  if (!t || t.kind !== kind) return null;
  if (t.expiresAt < nowIso()) { await db().remove('onetime', t.id); return null; }
  return t;
}
/** Uses the token up and returns its user, or null. */
export async function consume(token: unknown, kind: OneTime['kind']): Promise<string | null> {
  const t = await find(token, kind);
  if (!t) return null;
  await db().remove('onetime', t.id);
  return t.userId;
}
