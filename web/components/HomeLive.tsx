'use client';
import { useState } from 'react';

// The two pictures on the homepage that visitors can use: the deal list in the hero and the eight-area score.
type Tag = 'SEIS' | 'EIS' | 'Growth';
const DEALS: { i: string; name: string; what: string; tags: Tag[]; raised: string; of: string; pct: number }[] = [
  { i: 'TE', name: 'Tidewell Energy', what: 'Climate, SEIS and EIS', tags: ['SEIS', 'EIS'], raised: '£390k', of: '£600k', pct: 65 },
  { i: 'BM', name: 'Brindlemoor', what: 'Robotics, SEIS', tags: ['SEIS'], raised: '£180k', of: '£250k', pct: 72 },
  { i: 'QM', name: 'Quillmark', what: 'Software, EIS', tags: ['EIS'], raised: '£1.9m', of: '£2.5m', pct: 76 },
  { i: 'PL', name: 'Pellucid', what: 'Health, EIS', tags: ['EIS'], raised: '£3.1m', of: '£5m', pct: 62 },
  { i: 'CW', name: 'Castlewick', what: 'Logistics, growth', tags: ['Growth'], raised: '£6.2m', of: '£9m', pct: 69 },
];
const TABS: [string, Tag | 'All'][] = [['All', 'All'], ['SEIS (50%)', 'SEIS'], ['EIS (30%)', 'EIS'], ['Growth', 'Growth']];

/** The marketplace on a phone. The tabs filter the sample deals. */
export function MarketPhone() {
  const [tab, setTab] = useState<Tag | 'All'>('All');
  return (
    <div className="H-phone">
      <div className="H-pstat" aria-hidden="true"><b>9:41</b><span><i /><i /><i /></span></div>
      <b className="H-pt">Deals</b>
      <div className="H-pf" role="group" aria-label="Filter the sample deals">{TABS.map(([l, v]) => <button key={v} type="button" aria-pressed={tab === v} className={tab === v ? 'on' : undefined} onClick={() => setTab(v)}>{l}</button>)}</div>
      <p className="H-psample">Sample deals. Not real offers.</p>
      <ul className="H-mk" aria-live="polite">{DEALS.filter((d) => tab === 'All' || d.tags.includes(tab)).map((d) => (
        <li key={d.name}><span className="H-logo">{d.i}</span><div><b>{d.name}</b><small>{d.what}</small></div><div className="r"><b>{d.raised}</b><small>of {d.of}</small></div><div className="H-meter"><i style={{ width: `${d.pct}%` }} /></div></li>
      ))}</ul>
    </div>
  );
}

/** The eight areas in the order the team scores them (READY_AREAS), with sample marks out of five. */
const AREAS: [string, number, string][] = [
  ['Team', 4, 'Who runs it, what they’ve done before and who’s missing.'],
  ['Market', 4, 'Who buys this, how many of them there are and what they use today.'],
  ['Product', 5, 'Whether it works, and whether the company owns it.'],
  ['Traction', 4, 'Sales, pilots and customers, checked against documents.'],
  ['Financials', 3, 'Accounts, forecast and how many months of cash are left.'],
  ['Legal', 4, 'Contracts, ownership and anything that could stop the deal.'],
  ['Round terms', 4, 'The price, the kind of shares and who gets paid first.'],
  ['Data room', 5, 'Whether the documents are complete and agree with each other.'],
];
export function ScoreCard() {
  const [at, setAt] = useState(0);
  const total = AREAS.reduce((a, [, n]) => a + n, 0), cur = AREAS[at]!;
  return (
    <div className="H-score">
      <div className="H-sctop"><span>Sample score</span><b>{total}<small> / {AREAS.length * 5}</small></b></div>
      <ul>{AREAS.map(([a, n], i) => (
        <li key={a}><button type="button" className={i === at ? 'on' : undefined} aria-pressed={i === at} aria-label={`${a}, ${n} out of 5`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}><span>{a}</span><span className="H-pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((k) => <i key={k} className={k <= n ? 'f' : undefined} />)}</span></button></li>
      ))}</ul>
      <p aria-live="polite"><b>{cur[0]}.</b> {cur[2]}</p>
    </div>
  );
}
