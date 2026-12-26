import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { db, nowIso, type Message, type PublicUser, type Thread, type User } from './db';
import { demoMode } from './demo';
import { visibleTo } from './domain';
import { rateLimited, newId } from './security';

/*
 * Member messaging.
 * - Every message is encrypted before it is stored (AES-256-GCM, key in MESSAGE_KEY), so a database copy,
 *   backup or export can't be read. Only this server can read messages. Not end-to-end on purpose: as an
 *   investment platform the team must be able to review conversations for compliance and complaints, and
 *   every review is written to the activity log (see /admin/messages).
 * - Each pair of people has one Thread row (last message, unread counts), so the inbox reads one small row
 *   per conversation instead of every message, and a conversation loads by its pair id, 50 at a time.
 * - Who can message whom: canMessage() below. Members are limited to 30 messages an hour.
 */

const PREFIX = 'm1.';
function key(): Buffer {
  const k = process.env.MESSAGE_KEY;
  if (k && k.length >= 32) return createHash('sha256').update(k).digest();
  if (process.env.NODE_ENV !== 'production' || demoMode()) return createHash('sha256').update('dealflo-local-messages-only').digest();
  throw new Error('Set MESSAGE_KEY (32+ random characters) before members can send messages.');
}
export function sealText(plain: string): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return PREFIX + [iv, c.getAuthTag(), body].map((b) => b.toString('base64url')).join('.');
}
/** Reads a stored message. Text saved before encryption existed is returned as it is. */
export function openText(stored: string): string {
  if (!stored.startsWith(PREFIX)) return stored;
  try {
    const [iv, tag, body] = stored.slice(PREFIX.length).split('.').map((s) => Buffer.from(s, 'base64url'));
    const d = createDecipheriv('aes-256-gcm', key(), iv!); d.setAuthTag(tag!);
    return Buffer.concat([d.update(body!), d.final()]).toString('utf8');
  } catch {
    return 'This message can’t be read. The message key may have changed.';
  }
}

export const pairOf = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);
const preview = (t: string) => t.replace(/\s+/g, ' ').trim().slice(0, 140);

/** Store a message and update the conversation's row. Use for every message the site sends. */
/** email: false when the caller sends its own email about the same thing. */
export async function postMessage(from: string, to: string, text: string, opts: { email?: boolean } = {}): Promise<Message> {
  await migrateMessages();
  const at = nowIso(), pair = pairOf(from, to);
  const m: Message = { id: newId(), from, to, text: sealText(text), createdAt: at, pair };
  await db().put('messages', m);
  const t = await db().get('threads', pair);
  const unread = { ...(t?.unread ?? {}) };
  unread[to] = (unread[to] ?? 0) + 1;
  unread[from] = 0;
  const [a, b] = pair.split('~') as [string, string];
  await db().put('threads', { id: pair, a, b, count: (t?.count ?? 0) + 1, lastAt: at, lastFrom: from, last: sealText(preview(text)), unread, createdAt: t?.createdAt ?? at });
  // One email for the first unread message, then none until they've read it: a busy chat never floods an inbox.
  if (opts.email !== false && unread[to] === 1) {
    const { tell, link } = await import('./email');
    const who = (await db().get('users', from))?.name ?? 'A member';
    await tell([to], 'messages', { kind: 'new message', subject: `${who} sent you a message on Dealflo`, lines: ['Log in to read it and reply. Messages are private, so we don’t show them in emails.'], button: { label: 'Read the message', url: link(`/messages?with=${from}`) } });
  }
  return m;
}

export type Shown = { id: string; mine: boolean; text: string; at: string; read: boolean };
export const PAGE = 50;

/** One conversation, newest PAGE messages (or those before `before`). Marks the viewer's side as read. */
export async function loadConversation(meId: string, otherId: string, before?: string): Promise<{ items: Shown[]; more: boolean }> {
  await migrateMessages();
  const pair = pairOf(meId, otherId);
  const all = (await db().list('messages', { pair })).sort((x, y) => x.createdAt.localeCompare(y.createdAt));
  const upto = before ? all.filter((m) => m.createdAt < before) : all;
  const page = upto.slice(-PAGE);
  await markRead(meId, pair, all);
  return { items: page.map((m) => show(m, meId)), more: upto.length > page.length };
}
/** Messages after a time, for live updates. */
export async function newSince(meId: string, otherId: string, after: string): Promise<Shown[]> {
  const pair = pairOf(meId, otherId);
  const fresh = (await db().list('messages', { pair })).filter((m) => m.createdAt > after).sort((x, y) => x.createdAt.localeCompare(y.createdAt)).slice(-PAGE);
  if (fresh.some((m) => m.to === meId)) await markRead(meId, pair, fresh);
  return fresh.map((m) => show(m, meId));
}
const show = (m: Message, meId: string): Shown => ({ id: m.id, mine: m.from === meId, text: openText(m.text), at: m.createdAt, read: !!m.readAt });

async function markRead(meId: string, pair: string, msgs: Message[]) {
  const at = nowIso();
  for (const m of msgs) if (m.to === meId && !m.readAt) await db().patch('messages', m.id, { readAt: at });
  const t = await db().get('threads', pair);
  if (t && (t.unread[meId] ?? 0) > 0) await db().patch('threads', pair, { unread: { ...t.unread, [meId]: 0 } });
}

export type InboxRow = { otherId: string; last: string; lastAt: string; lastMine: boolean; unread: number; count: number };
/** The viewer's conversations, newest first. Reads one row per conversation, never the messages. */
export async function inbox(meId: string): Promise<InboxRow[]> {
  await migrateMessages();
  const [as, bs] = await Promise.all([db().list('threads', { a: meId }), db().list('threads', { b: meId })]);
  return [...as, ...bs].sort((x, y) => y.lastAt.localeCompare(x.lastAt)).map((t) => ({
    otherId: t.a === meId ? t.b : t.a, last: openText(t.last), lastAt: t.lastAt, lastMine: t.lastFrom === meId, unread: t.unread[meId] ?? 0, count: t.count,
  }));
}
export async function unreadTotal(meId: string): Promise<number> {
  return (await inbox(meId)).reduce((n, r) => n + r.unread, 0);
}

/**
 * Who may start or continue a conversation. Returns null when allowed, or the reason it isn't.
 * - The team can message anyone, and anyone can message the team.
 * - Anyone can reply once the other person has written to them.
 * - Investors, dealmakers, advisors and partners can message the founder of a deal they can see.
 * - Founders can message people who signed the NDA, committed or asked a question on their deals.
 * - Partner firms and their clients can message each other; syndicate leads and members too.
 */
export async function canMessage(me: PublicUser, other: User | PublicUser): Promise<string | null> {
  if (me.id === other.id) return 'You can’t message yourself.';
  if (other.suspended) return 'This account isn’t active.';
  if (me.role === 'irm' || other.role === 'irm') return null;
  const t = await db().get('threads', pairOf(me.id, other.id));
  if (t && t.lastFrom === other.id) return null;
  if (t && (await db().list('messages', { pair: t.id })).some((m) => m.from === other.id)) return null;
  if (me.partnerId === other.id || other.partnerId === me.id) return null;
  const syns = await db().list('syndicates');
  if (syns.some((s) => (s.leadId === me.id && s.members.includes(other.id)) || (s.leadId === other.id && s.members.includes(me.id)))) return null;
  if (other.role === 'founder' && ['investor', 'dealmaker', 'advisor', 'partner'].includes(me.role)) {
    const deals = await db().list('deals', { founderId: other.id });
    if (deals.some((d) => visibleTo(d, me))) return null;
  }
  if (me.role === 'founder') {
    const mine = new Set((await db().list('deals', { founderId: me.id })).map((d) => d.id));
    const [ndas, commits, qs] = await Promise.all([db().list('ndas', { userId: other.id }), db().list('commits', { userId: other.id }), db().list('questions', { userId: other.id })]);
    if ([...ndas, ...commits, ...qs].some((x) => mine.has(x.dealId))) return null;
  }
  return 'You can message founders of deals you can see, people in your deal rooms, your partner firm or syndicate, and the team. To reach someone else, ask the team.';
}

/** Members: 30 messages an hour. Team: 300. */
export const overLimit = (u: PublicUser) => rateLimited(u.id, 'message', u.role === 'irm' ? 300 : 30, 60 * 60_000);

/**
 * One-off upgrade of messages saved before this version: encrypts their text, gives each its pair id and
 * builds the conversation rows. Runs once per database (a settings row records it), then is a no-op.
 */
let migrated: Promise<void> | null = null;
export function migrateMessages(): Promise<void> {
  migrated ??= (async () => {
    if (await db().get('settings', 'messages-v2')) return;
    const old = (await db().list('messages')).filter((m) => !m.pair).sort((x, y) => x.createdAt.localeCompare(y.createdAt));
    const threads = new Map<string, Thread>();
    for (const t of await db().list('threads')) threads.set(t.id, t);
    for (const m of old) {
      const pair = pairOf(m.from, m.to);
      const text = openText(m.text);
      await db().patch('messages', m.id, { pair, text: sealText(text), readAt: m.readAt ?? m.createdAt });
      const t = threads.get(pair);
      const [a, b] = pair.split('~') as [string, string];
      if (!t || t.lastAt <= m.createdAt) threads.set(pair, { id: pair, a, b, count: (t?.count ?? 0) + 1, lastAt: m.createdAt, lastFrom: m.from, last: sealText(preview(text)), unread: t?.unread ?? {}, createdAt: t?.createdAt ?? m.createdAt });
      else t.count += 1;
    }
    for (const t of threads.values()) await db().put('threads', t);
    await db().put('settings', { id: 'messages-v2', updatedAt: nowIso() });
  })().catch((e) => { migrated = null; throw e; });
  return migrated;
}
/** For tests and the demo reset. */
export function resetMigrationFlag() { migrated = null; }
