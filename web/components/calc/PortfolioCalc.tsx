'use client';
import { useState } from 'react';
import { OUTCOMES, PRESETS, portfolio } from '@/lib/calcs';
import { Cell, Num, Shell, Tiles, gbp, pc } from './parts';

/** Investors: what spreading money across start-ups does, under outcomes you set. */
export function PortfolioCalc() {
  const [v, setV] = useState({ budget: 50000, years: 7, rows: PRESETS.Mixed!, carry: true, carryPct: 20 });
  const r = portfolio(v);
  const setRow = (k: number, f: 'count' | 'multiple', n: number) => setV((x) => ({ ...x, rows: x.rows.map((row, i) => (i === k ? { ...row, [f]: n } : row)) }));
  return (
    <Shell note="Illustrative scenarios, not forecasts or measured failure rates. Spreading your money doesn’t guarantee gains or protect against losses, and you could lose everything. Tax relief, dilution, follow-on rounds and reinvestment aren’t included."
      inputs={<>
        <section className="card col"><h2 className="s">Your start-up budget</h2><div className="form">
          <Num label="Total to invest" value={v.budget} onChange={(n) => setV((x) => ({ ...x, budget: n }))} />
          <Num label="Years until exits" value={v.years} onChange={(n) => setV((x) => ({ ...x, years: n }))} kind="yrs" />
        </div></section>
        <section className="card col"><div className="row between"><h2 className="s">How the companies turn out</h2><span className="row">{Object.keys(PRESETS).map((k) => <button key={k} type="button" className="btn xs o" onClick={() => setV((x) => ({ ...x, rows: PRESETS[k]! }))}>{k}</button>)}</span></div>
          <p className="note" style={{ margin: 0 }}>Set how many companies end each way, and what each returns as a multiple of what went in. These are your assumptions.</p>
          <table className="tbl"><thead><tr><th>Outcome</th><th>Companies</th><th>Returns</th></tr></thead><tbody>
            {OUTCOMES.map((o, k) => <tr key={o}><td>{o}</td><td><Cell label={`${o}: companies`} value={v.rows[k]!.count} onChange={(n) => setRow(k, 'count', Math.round(n))} /></td><td><Cell label={`${o}: multiple`} value={v.rows[k]!.multiple} onChange={(n) => setRow(k, 'multiple', n)} suffix="×" /></td></tr>)}
          </tbody></table></section>
        <section className="card col"><div className="row between"><h2 className="s">Carry on gains</h2><label className="check"><input type="checkbox" checked={v.carry} onChange={(e) => setV((x) => ({ ...x, carry: e.target.checked }))} /><span>Include</span></label></div>
          {v.carry && <Num label="Carry" value={v.carryPct} onChange={(n) => setV((x) => ({ ...x, carryPct: n }))} kind="pct" help="Taken company by company on gains above what went in. Losses elsewhere don’t reduce it." />}</section>
      </>}
      results={<>
        <span className="note">Back to you, before tax</span><b className="rp-big">{gbp(r.net)}</b>
        <Tiles items={[['Gain or loss', gbp(r.gain), `${r.multiple.toFixed(2)}× your money`], ['A year, if all exit together', r.multiple > 0 ? pc(r.annualised, 1) : '—'], ['Companies', String(r.n), `${gbp(r.each)} in each`], ['From the single best exit', r.net ? pc(r.biggestShare) : '—', 'of everything you get back']]} />
        <p className="rp-note">If every company failed you’d get back £0. In this scenario {gbp(r.lostToFailures)} goes into companies that fail.</p>
      </>}
      below={<section className="card col"><h2 className="s">Where the money ends up</h2>
        <div className="pf-bars" role="img" aria-label={r.rows.map((x) => `${x.label}: ${gbp(x.net)}`).join(', ')}>{r.rows.filter((x) => x.count).map((x, i) => <div key={x.label}><span>{x.label} <small>({x.count})</small></span><div><i style={{ width: `${r.rows.reduce((m, y) => Math.max(m, y.invested, y.net), 1) ? (x.invested / r.rows.reduce((m, y) => Math.max(m, y.invested, y.net), 1)) * 100 : 0}%` }} className="in" /><i style={{ width: `${(x.net / r.rows.reduce((m, y) => Math.max(m, y.invested, y.net), 1)) * 100}%` }} className={`out o${i}`} /></div><b>{gbp(x.invested)} in, {gbp(x.net)} back</b></div>)}</div>
        <p className="legend"><span><i style={{ background: '#C2D0E3' }} />Put in</span><span><i style={{ background: 'var(--navy)' }} />Back, after carry</span></p>
        <table className="tbl"><thead><tr><th>Step</th><th className="n">Amount</th></tr></thead><tbody>
          <tr><td>Your budget, all into shares</td><td className="n">{gbp(r.budget)}</td></tr><tr><td>Exits before carry</td><td className="n">{gbp(r.gross)}</td></tr><tr><td>Carry</td><td className="n">{gbp(-r.carry)}</td></tr><tr className="on"><td>Back to you</td><td className="n">{gbp(r.net)}</td></tr></tbody></table>
      </section>} />
  );
}
