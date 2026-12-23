'use client';
import { useState } from 'react';
import { raise } from '@/lib/calcs';
import { Num, Picks, Shell, Tiles, gbp } from './parts';

const PACKAGES: [number, string][] = [[495, 'Listing, £495'], [1495, 'Investor ready, £1,495']];
/** Founders: what a raise brings in against the package fee, and what that money would take to earn. */
export function RaiseCalc({ initialTarget = 250000 }: { initialTarget?: number }) {
  const [v, setV] = useState({ target: initialTarget, fee: 1495, achievedPct: 100, ticket: 25000, margin: 15, investorBudget: 100000 });
  const set = (k: keyof typeof v) => (n: number) => setV((x) => ({ ...x, [k]: n }));
  const r = raise(v);
  return (
    <Shell note="An illustration, not a promise of funding, introductions or a close. Raising equity dilutes your ownership. The package fee pays for preparation and services, not for investment. Investors’ own costs are paid by them on top of what they invest."
      inputs={<>
        <section className="card col"><h2 className="s">Your raise</h2>
          <Num label="Amount you’re raising" value={v.target} onChange={set('target')} /><Picks options={[100000, 250000, 1000000, 4000000]} value={v.target} onPick={set('target')} fmt={(n) => (n >= 1e6 ? `£${n / 1e6}m` : `£${n / 1e3}k`)} />
          <div className="form">
            <label className="f">Package<select value={PACKAGES.some(([p]) => p === v.fee) ? v.fee : 0} onChange={(e) => Number(e.target.value) && set('fee')(Number(e.target.value))}>{PACKAGES.map(([p, l]) => <option key={p} value={p}>{l}</option>)}<option value={0}>Other amount</option></select></label>
            <Num label="Package fee" value={v.fee} onChange={set('fee')} />
            <label className="f full">Share of the target you raise: {v.achievedPct}%<input type="range" min={0} max={100} step={5} value={v.achievedPct} onChange={(e) => set('achievedPct')(Number(e.target.value))} /></label>
          </div></section>
        <section className="card col"><h2 className="s">One line on your cap table</h2>
          <p className="note" style={{ margin: 0 }}>Investors come in through one Dealflo SPV, so your cap table shows a single shareholder however many people back you.</p>
          <Num label="Typical cheque" value={v.ticket} onChange={set('ticket')} />
        </section>
        <section className="card col"><h2 className="s">What that money would take to earn</h2>
          <Num label="Your profit margin" value={v.margin} onChange={set('margin')} kind="pct" help="To make the same amount as profit, how much would you have to sell?" />
          <Picks options={[5, 10, 15, 25]} value={v.margin} onPick={set('margin')} fmt={(n) => `${n}%`} />
        </section>
      </>}
      results={<>
        <span className="note">Capital in if you hit {v.achievedPct}% of target</span><b className="rp-big">{gbp(r.received)}</b>
        <Tiles items={[['Package fee', gbp(r.fee), `${r.feePct.toFixed(2)}% of your target`], ['Raised for each £1 of fee', r.perPound ? `£${Math.round(r.perPound)}` : '—'], ['Investors at that cheque size', String(r.investors), 'one SPV line on your cap table'], ['Sales needed to earn it as profit', gbp(r.salesForSame), `at a ${v.margin}% margin`]]} />
        <p className="rp-note">Raising isn’t income: you give up shares for it. The comparison shows how much selling it would take to fund the same plans from profit.</p>
      </>}
      below={<section className="card col"><h2 className="s">What the investor-ready package includes</h2>
        <ul className="hl">{['An investor-readiness review across eight areas', 'Your Dealflo deal page, with charts from your deck and figures', 'A founder pitch video', 'Your data room organised for due diligence', 'Shown to reviewed private investors (subject to their checks)', 'Dealmakers who may introduce investors (no introductions guaranteed)', 'One pooled SPV for the round', 'A simple cap table: one SPV shareholder'].map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="note" style={{ margin: 0 }}>Most investors spread their money: someone with {gbp(v.investorBudget)} to put into start-ups might back four companies with about {gbp(r.perCompany)} each. Dealflo puts your round in front of them alongside others, never instead of their own checks.</p>
      </section>} />
  );
}
