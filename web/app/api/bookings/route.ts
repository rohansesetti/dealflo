import { NextResponse } from 'next/server';
import { SlotTakenError, store } from '@/lib/store';
import { isOfferedSlot } from '@/lib/slots';
import { clientIp, rateLimited, sameOrigin, tokenMatches } from '@/lib/security';

export const dynamic = 'force-dynamic';

// Step 2: book (or move) the intro call. Needs the private token from step 1.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (rateLimited(clientIp(req.headers), 'book', 20, 60 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }
  let body: { id?: unknown; token?: unknown; slot?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (typeof body.id !== 'string' || body.id.length > 64) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  if (!isOfferedSlot(body.slot)) return NextResponse.json({ error: 'That time is not available.' }, { status: 422 });

  const app = await store().getApplication(body.id);
  if (!app || !tokenMatches(body.token, app.tokenHash)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try {
    await store().bookSlot(app.id, body.slot);
  } catch (e) {
    if (e instanceof SlotTakenError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ slot: body.slot });
}
