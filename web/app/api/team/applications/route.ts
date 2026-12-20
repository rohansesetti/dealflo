import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { STATUSES, httpsUrl, type Status } from '@/lib/validation';
import { sameOrigin } from '@/lib/security';

export const dynamic = 'force-dynamic';
// Protected by middleware.ts (team login). Never returns token hashes.

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  let body: { id?: unknown; status?: unknown; meetLink?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (typeof body.id !== 'string') return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const fields: { status?: Status; meetLink?: string | null } = {};
  if (body.status !== undefined) {
    if (!(STATUSES as readonly unknown[]).includes(body.status)) return NextResponse.json({ error: 'Bad status' }, { status: 422 });
    fields.status = body.status as Status;
  }
  if (body.meetLink !== undefined) {
    const link = httpsUrl(body.meetLink);
    if (body.meetLink && !link) return NextResponse.json({ error: 'Use a full https:// link.' }, { status: 422 });
    fields.meetLink = link || null;
  }
  const app = await store().updateApplication(body.id, fields);
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { tokenHash: _omit, ...safe } = app;
  return NextResponse.json(safe);
}
