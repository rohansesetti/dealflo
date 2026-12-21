import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { toCsv } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// CSV download of the outreach list. Team only.
export async function GET() {
  const me = await currentUser();
  if (!me || me.role !== 'irm') return new NextResponse('Not allowed', { status: 403 });
  const [list, users] = await Promise.all([db().list('prospects'), db().list('users')]);
  const nm = new Map(users.map((u) => [u.id, u.name]));
  const rows = list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((p) => [p.name, p.email, p.firm, p.title, p.phone, p.linkedin, p.kind, p.source, p.tags.join('; '), p.stage, p.sent, p.next ?? '', p.ownerId ? nm.get(p.ownerId) ?? '' : '', p.lastTouch?.slice(0, 10) ?? '', p.createdAt.slice(0, 10)]);
  const csv = toCsv(['Name', 'Email', 'Firm', 'Title', 'Phone', 'LinkedIn', 'Type', 'Source', 'Tags', 'Stage', 'Emails sent', 'Next follow-up', 'Owner', 'Last touch', 'Added'], rows);
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="dealflo-outreach.csv"', 'Cache-Control': 'no-store' } });
}
