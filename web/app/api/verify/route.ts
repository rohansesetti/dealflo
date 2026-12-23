import { NextResponse } from 'next/server';
import { db, nowIso } from '@/lib/db';
import { consume } from '@/lib/onetime';

// The link in the confirm-your-email message.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = await consume(url.searchParams.get('t'), 'verify');
  const to = new URL('/dashboard', url);
  if (!userId) { to.pathname = '/login'; to.searchParams.set('error', 'That link has expired or was already used. Log in to get a new one.'); return NextResponse.redirect(to, 303); }
  const u = await db().get('users', userId);
  if (u && !u.emailVerifiedAt) await db().patch('users', userId, { emailVerifiedAt: nowIso() });
  to.searchParams.set('ok', 'Thanks, your email is confirmed.');
  return NextResponse.redirect(to, 303);
}
