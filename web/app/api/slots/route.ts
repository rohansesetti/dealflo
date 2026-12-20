import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { allSlots, bookableDays } from '@/lib/slots';

export const dynamic = 'force-dynamic';

// Which times are free. Holds no personal data.
export async function GET() {
  const taken = new Set(await store().takenSlots());
  const days = bookableDays();
  const free = allSlots().filter((s) => !taken.has(s));
  return NextResponse.json({ days, free }, { headers: { 'Cache-Control': 'no-store' } });
}
