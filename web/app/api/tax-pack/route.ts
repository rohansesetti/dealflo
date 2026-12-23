import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { taxPack, taxYearOf } from '@/lib/taxpack';
import { today } from '@/lib/format';

const cell = (v: string | number) => { const s = String(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** The investor's tax pack as CSV. A partner firm may download a client's pack only if the client shares it. */
export async function GET(req: Request) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const url = new URL(req.url), year = url.searchParams.get('year') ?? taxYearOf(today()), forId = url.searchParams.get('client');
  if (!/^\d{4}\/\d{2}$/.test(year)) return NextResponse.json({ error: 'Bad year' }, { status: 400 });
  let who = me.id;
  if (forId) {
    const c = await db().get('users', forId);
    if (!c || !(me.role === 'irm' || (me.role === 'partner' && c.partnerId === me.id && c.sharePartner))) return NextResponse.json({ error: 'Not shared with you' }, { status: 403 });
    who = c.id;
  } else if (me.role !== 'investor') return NextResponse.json({ error: 'Investors only' }, { status: 403 });
  const [commits, deals] = await Promise.all([db().list('commits', { userId: who }), db().list('deals')]);
  const p = taxPack(who, commits, deals, year);
  const head = ['Company', 'Scheme', 'Commitment date', 'Amount', 'Relief rate', 'Relief', 'Funds sent', 'Certificate received', 'Claimed'];
  const body = p.rows.map((r) => [r.company, r.scheme, r.date, r.amount, `${r.rate * 100}%`, r.relief, r.funds ? 'Yes' : 'No', r.cert ? 'Yes' : 'No', r.claimed ? 'Yes' : 'No'].map(cell).join(','));
  return new NextResponse([head.join(','), ...body].join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="dealflo-tax-pack-${year.replace('/', '-')}.csv"`, 'Cache-Control': 'no-store' } });
}
