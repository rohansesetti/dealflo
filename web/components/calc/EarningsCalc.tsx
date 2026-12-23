'use client';
import { useState } from 'react';
import { earnings } from '@/lib/calcs';
import { Num, Shell, Tiles, gbp } from './parts';

/** Dealmakers: what introductions and packages could earn in a year, with carry modelled separately. */
export function EarningsCalc() {
  const [v, setV] = useState({ sourced: 12, completionPct: 25, avgRaise: 250000, ratePct: 1, packages: 6, perPackage: 300, carry: true, exitPct: 30, exitMultiple: 3, carryPct: 20, carrySharePct: 10, years: 7 });
  const set = (k: keyof typeof v) => (n: number) => setV((x) => ({ ...x, [k]: n }));
  const r = earnings(v);
  return (
    <Shell note="An illustration, not a promise of earnings. You earn only on rounds you introduced that complete, and on terms in your dealmaker agreement, which take precedence over anything here. Carry can be zero, late or never paid. Tax, costs and your time aren’t included."
      inputs={<>
        <section className="card col"><h2 className="s">Your pipeline</h2><div className="form">
          <Num label="Companies you introduce a year" value={v.sourced} onChange={set('sourced')} kind="n" />
          <Num label="Share that complete a round" value={v.completionPct} onChange={set('completionPct')} kind="pct" />
          <Num label="Average round size" value={v.avgRaise} onChange={set('avgRaise')} />
          <Num label="Your rate on capital raised" value={v.ratePct} onChange={set('ratePct')} kind="pct" help="As set in your dealmaker agreement." />
        </div></section>
        <section className="card col"><h2 className="s">Founder packages</h2><div className="form">
          <Num label="Founders you bring who buy a package, a year" value={v.packages} onChange={set('packages')} kind="n" />
          <Num label="Your earnings per package" value={v.perPackage} onChange={set('perPackage')} help="As set in your dealmaker agreement." />
        </div></section>
        <section className="card col"><div className="row between"><h2 className="s">Carry, if companies exit</h2><label className="check"><input type="checkbox" checked={v.carry} onChange={(e) => setV((x) => ({ ...x, carry: e.target.checked }))} /><span>Include</span></label></div>
          {v.carry && <div className="form">
            <Num label="Share of this year’s deals that exit" value={v.exitPct} onChange={set('exitPct')} kind="pct" />
            <Num label="Exit value, times what investors paid" value={v.exitMultiple} onChange={set('exitMultiple')} kind="x" />
            <Num label="Carry on gains" value={v.carryPct} onChange={set('carryPct')} kind="pct" help="From each deal’s terms." />
            <Num label="Your share of the carry" value={v.carrySharePct} onChange={set('carrySharePct')} kind="pct" />
            <Num label="Years until exit" value={v.years} onChange={set('years')} kind="yrs" />
          </div>}</section>
      </>}
      results={<>
        <span className="note">Earnings in a year, before carry</span><b className="rp-big">{gbp(r.annual)}</b>
        <Tiles items={[['A month, on average', gbp(r.monthly), 'not a salary: paid as rounds close'], ['Rounds completed', String(r.deals)], ['Per completed round', gbp(r.perDeal)], ['From packages', gbp(r.packageEarn)], ['Capital you helped raise', gbp(r.capital)], ...(v.carry ? [['Possible carry, once', gbp(r.myCarry), `about ${r.years} years out, from this year’s deals`] as [string, string, string]] : [])]} />
      </>}
      below={<section className="card col"><h2 className="s">If more of your introductions close</h2>
        <table className="tbl"><thead><tr><th>Rounds completed a year</th><th className="n">From rounds</th><th className="n">With packages</th><th className="n">A month</th></tr></thead>
          <tbody>{[1, 2, 4, 8].map((n) => { const a = n * r.perDeal + r.packageEarn; return <tr key={n} className={n === r.deals ? 'on' : undefined}><td>{n}</td><td className="n">{gbp(n * r.perDeal)}</td><td className="n">{gbp(a)}</td><td className="n">{gbp(a / 12)}</td></tr>; })}</tbody></table></section>} />
  );
}
