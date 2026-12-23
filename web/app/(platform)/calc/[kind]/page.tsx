import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { onboarded } from '@/lib/onboarding';
import { CALCS, type CalcKind } from '@/lib/calcList';
import { PageHeader } from '@/components/ui';
import { RaiseCalc } from '@/components/calc/RaiseCalc';
import { EarningsCalc } from '@/components/calc/EarningsCalc';
import { ReturnsCalc } from '@/components/calc/ReturnsCalc';
import { PortfolioCalc } from '@/components/calc/PortfolioCalc';

type P = { params: Promise<{ kind: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Calc({ params, searchParams }: P) {
  const { kind } = await params, sp = await searchParams;
  if (!(kind in CALCS)) notFound();
  const c = CALCS[kind as CalcKind];
  const me = await requireUser();
  if (!c.roles.includes(me.role)) redirect('/dashboard');
  // From a deal page: model that company's round (only for people who can see the deal).
  let initial: { scheme?: 'SEIS' | 'EIS'; amount?: number; company?: string } | undefined;
  let raiseTarget: number | undefined;
  if (kind === 'returns' && typeof sp.deal === 'string' && /^[\w-]{1,120}$/.test(sp.deal) && onboarded(me)) {
    const d = await db().get('deals', sp.deal);
    if (d && visibleTo(d, me) && d.relief !== 'None') initial = { scheme: d.relief === 'EIS' ? 'EIS' : 'SEIS', amount: Math.max(10000, d.minTicket || 0), company: d.company };
  }
  if (kind === 'raise' && me.role === 'founder') {
    const mine = (await db().list('deals', { founderId: me.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    raiseTarget = mine?.round || undefined;
  }
  return (
    <>
      <PageHeader icon={c.icon} title={c.title} sub={c.sub} />
      {kind === 'raise' && <RaiseCalc initialTarget={raiseTarget} />}
      {kind === 'earnings' && <EarningsCalc />}
      {kind === 'returns' && <ReturnsCalc initial={initial} />}
      {kind === 'portfolio' && <PortfolioCalc />}
      {(kind === 'returns' || kind === 'portfolio') && <p className="note"><Link href={kind === 'returns' ? '/calc/portfolio' : '/calc/returns'}>{kind === 'returns' ? 'See what spreading your money across companies does' : 'Model one investment with tax relief'}</Link> · <Link href="/risk">Risk summary</Link></p>}
    </>
  );
}
