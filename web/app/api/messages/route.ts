import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { newSince, unreadTotal } from '@/lib/messages';

// Live updates for an open conversation: messages after `after`, plus the viewer's unread total.
// Signed-in members only, and only for conversations they are in (the pair is built from their own id).
export const dynamic = 'force-dynamic';
const ID = /^[\w-]{1,80}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;

export async function GET(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: 'Sign in' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const u = new URL(req.url);
  const withId = u.searchParams.get('with') ?? '', after = u.searchParams.get('after') ?? '';
  if (!ID.test(withId) || !ISO.test(after)) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const [items, unread] = await Promise.all([newSince(me.id, withId, after), unreadTotal(me.id)]);
  return NextResponse.json({ items, unread }, { headers: { 'Cache-Control': 'no-store' } });
}
