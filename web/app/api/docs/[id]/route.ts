import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db, nowIso } from '@/lib/db';
import { httpsUrl } from '@/lib/validation';

export const dynamic = 'force-dynamic';

// Opens a data-room document: only for the deal's owner, the team, or investors who signed the NDA. Every open is logged.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me) return NextResponse.redirect(new URL('/login', req.url));
  const { id } = await ctx.params;
  const doc = /^[A-Za-z0-9_-]{1,120}$/.test(id) ? await db().get('docs', id) : null;
  const deal = doc ? await db().get('deals', doc.dealId) : null;
  if (!doc || !deal) return new NextResponse('Not found', { status: 404 });
  const owner = me.role === 'irm' || deal.founderId === me.id;
  if (!owner && !(await db().get('ndas', `${deal.id}_${me.id}`))) return new NextResponse('Sign the NDA first.', { status: 403 });
  const url = httpsUrl(doc.url);
  if (!url) return new NextResponse('This document has no valid link.', { status: 404 });
  if (!owner) {
    const key = `${deal.id}_${me.id}`, v = await db().get('views', key), at = nowIso();
    await db().put('views', { id: key, dealId: deal.id, userId: me.id, count: v?.count ?? 1, first: v?.first ?? at, last: at, docs: [...new Set([...(v?.docs ?? []), doc.id])] });
  }
  return NextResponse.redirect(url, { status: 303, headers: { 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' } });
}
