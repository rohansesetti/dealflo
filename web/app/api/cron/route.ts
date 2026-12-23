import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { runNudges } from '@/lib/nudges';

// Called on a schedule (vercel.json, or any cron service) with Authorization: Bearer <CRON_SECRET>.
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = Buffer.from(req.headers.get('authorization') ?? ''), want = Buffer.from(`Bearer ${secret ?? ''}`);
  if (!secret || secret.length < 16 || got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  return NextResponse.json({ ok: true, sent: await runNudges() });
}
