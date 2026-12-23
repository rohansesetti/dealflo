import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Commit, Deal } from '@/lib/db/types';
import { dealStats, equityPct } from '@/lib/domain';
import { daysTo, initials, money, pct } from '@/lib/format';
import { Chip } from './ui';
import { RoundMeter } from './RoundMeter';

export const statusTone = (s: Deal['status']) => (s === 'live' ? 'ok' : s === 'closing' ? 'blue' : s === 'review' ? 'gold' : '') as 'ok' | 'blue' | 'gold' | '';
export const STATUS_LABEL: Record<Deal['status'], string> = { draft: 'Draft', review: 'In review', live: 'Live', closing: 'Closing', closed: 'Closed' };

/** One deal in a grid. The whole card opens the deal; `extra` (e.g. an unsave button) sits above the link. */
export function DealCard({ d, commits, extra }: { d: Deal; commits: Commit[]; extra?: ReactNode }) {
  const s = dealStats(d, commits);
  const n = daysTo(d.closes);
  const when = n == null ? '' : n < 0 ? 'Closed' : n === 0 ? 'Closes today' : n === 1 ? '1 day left' : `${n} days left`;
  return (
    <article className="deal">
      <header>
        <span className="logo" aria-hidden="true">{initials(d.company)}</span>
        <div style={{ minWidth: 0 }}><h3><Link className="stretch" href={`/deals/${d.id}`}>{d.company}</Link></h3><p>{d.sector}, {d.stage}, {d.location}</p></div>
        {d.relief !== 'None' && <Chip tone="gold">{d.relief}</Chip>}
      </header>
      <p>{d.tagline}</p>
      <div className="col" style={{ gap: 8 }}>
        <RoundMeter hard={s.hard} soft={s.soft} round={s.round} minClose={d.minClose} />
        <div className="dfig"><span><b>{money(s.hard + s.soft)}</b> of {money(s.round)}</span><span className={n != null && n >= 0 && n <= 14 ? 'soon' : undefined}>{d.status === 'closing' ? 'Closing' : when}</span></div>
      </div>
      <dl>
        <div><dt>Valuation</dt><dd>{d.valuation ? money(d.valuation) : '—'}</dd></div>
        <div><dt>Equity</dt><dd>{d.valuation ? pct(equityPct(d)) : '—'}</dd></div>
        <div><dt>Minimum</dt><dd>{d.minTicket ? money(d.minTicket) : '—'}</dd></div>
      </dl>
      {extra && <div className="dx">{extra}</div>}
    </article>
  );
}
