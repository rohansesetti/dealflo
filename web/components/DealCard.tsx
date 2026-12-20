import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Commit, Deal } from '@/lib/db/types';
import { dealStats, equityPct } from '@/lib/domain';
import { initials, money, pct } from '@/lib/format';
import { Chip, Meter } from './ui';

export const statusTone = (s: Deal['status']) => (s === 'live' ? 'ok' : s === 'closing' ? 'blue' : s === 'review' ? 'gold' : '') as 'ok' | 'blue' | 'gold' | '';
export const STATUS_LABEL: Record<Deal['status'], string> = { draft: 'Draft', review: 'In review', live: 'Live', closing: 'Closing', closed: 'Closed' };

export function DealCard({ d, commits, extra }: { d: Deal; commits: Commit[]; extra?: ReactNode }) {
  const s = dealStats(d, commits);
  return (
    <article className="card dcard">
      <div className="row between" style={{ flexWrap: 'nowrap' }}>
        <span className="row" style={{ flexWrap: 'nowrap', gap: 10 }}><span className="logo">{initials(d.company)}</span>
          <span><Link href={`/deals/${d.id}`} style={{ textDecoration: 'none', color: 'inherit' }}><h3>{d.company}</h3></Link><span className="note">{d.stage} · {d.location}</span></span></span>
        <Chip tone="blue">{d.sector}</Chip>
      </div>
      <div className="row" style={{ gap: 6 }}><Chip tone={statusTone(d.status)}>{STATUS_LABEL[d.status]}</Chip>{d.relief !== 'None' && <Chip tone="gold">{d.relief}</Chip>}</div>
      <p className="note" style={{ margin: 0 }}>{d.tagline}</p>
      <div className="trio"><span>Raising<b>{money(d.round)}</b></span><span>Valuation<b>{d.valuation ? money(d.valuation) : '—'}</b></span><span>Equity<b>{d.valuation ? pct(equityPct(d)) : '—'}</b></span></div>
      <Meter value={s.pct} /><span className="note">{money(s.hard + s.soft)} committed or soft-circled</span>
      <div className="row between"><Link className="btn sm" href={`/deals/${d.id}`}>View deal</Link>{extra}</div>
    </article>
  );
}
