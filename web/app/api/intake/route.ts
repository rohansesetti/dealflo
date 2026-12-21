import { NextResponse } from 'next/server';
import { store, type Application } from '@/lib/store';
import { validateIntake } from '@/lib/validation';
import { advanceProspect } from '@/lib/pipeline';
import { clientIp, newId, newToken, rateLimited, sameOrigin } from '@/lib/security';

export const dynamic = 'force-dynamic';

// Step 1: a visitor sends their material. Returns an id and a private token for booking.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (rateLimited(clientIp(req.headers), 'intake', 5, 60 * 60_000)) {
    return NextResponse.json({ error: 'Too many submissions. Try again later.' }, { status: 429 });
  }
  const raw = await req.text();
  if (raw.length > 20_000) return NextResponse.json({ error: 'Too large' }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  // Honeypot: real people never fill the hidden "company_url" field.
  if (body && typeof body === 'object' && (body as Record<string, unknown>).company_url) {
    return NextResponse.json({ id: newId(), token: newToken().token });
  }
  const v = validateIntake(body);
  if (!v.ok) return NextResponse.json({ errors: v.errors }, { status: 422 });

  const { token, hash } = newToken();
  const now = new Date().toISOString();
  const app: Application = { ...v.data, id: newId(), status: 'New', createdAt: now, updatedAt: now, tokenHash: hash, slot: null, meetLink: null };
  await store().createApplication(app);
  // Someone the team has been emailing just applied for a call: move them along the outreach pipeline.
  await advanceProspect(app.email, 'Call booked');
  return NextResponse.json({ id: app.id, token }, { status: 201 });
}
