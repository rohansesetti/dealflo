import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { buildReport, REPORTS, toCsv, type ReportType } from '@/lib/reports';

export const dynamic = 'force-dynamic';

// CSV download of a report. Team only.
export async function GET(req: Request) {
  const me = await currentUser();
  if (!me || me.role !== 'irm') return new NextResponse('Not allowed', { status: 403 });
  const u = new URL(req.url);
  const type = (Object.keys(REPORTS) as ReportType[]).includes(u.searchParams.get('type') as ReportType) ? (u.searchParams.get('type') as ReportType) : 'activity';
  const months = [3, 6, 12].includes(Number(u.searchParams.get('months'))) ? Number(u.searchParams.get('months')) : 6;
  const { head, rows } = await buildReport(type, months);
  return new NextResponse(toCsv(head, rows), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="dealflo-${type}-${months}m.csv"`, 'Cache-Control': 'no-store' } });
}
