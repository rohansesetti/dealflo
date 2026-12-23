'use client';
import { useState } from 'react';
import { returns, type Scheme } from '@/lib/calcs';
import { Num, Picks, Seg, Shell, Tiles, gbp, pc } from './parts';

/** Investors: one investment, with SEIS/EIS relief, a hypothetical exit and the total-loss case, against cash savings. */
export function ReturnsCalc({ initial }: { initial?: { scheme?: Scheme; amount?: number; company?: string } }) {
  const [v, setV] = useState({ scheme: (initial?.scheme ?? 'SEIS') as Scheme, amount: initial?.amount || 10000, taxAvailable: 50000, allowanceUsed: 0, multiple: 3, years: 5, carryPct: 20, lossRate: 0.45, savingsPct: 3 });
  const set = (k: keyof typeof v) => (n: number) => setV((x) => ({ ...x, [k]: n }));
  const r = returns(v);
  const zero = returns({ ...v, multiple: 0 }), one = returns({ ...v, multiple: 1 });
  return (
    <Shell note="Illustrations, not forecasts or advice. Most start-ups fail, and you could lose everything you invest. Relief depends on your circumstances and the company keeping its status; shares must usually be held for 3 years. Inflation, tax on savings interest and dilution from later rounds aren’t included. Nothing you type leaves this page."
      inputs={<>
        {initial?.company && <p className="rp-note">Modelling an investment in <b>{initial.company}</b>. The exit figures are made up to show how the maths works, not a view on the company.</p>}
        <section className="card col"><h2 className="s">The investment</h2>
          <Seg label="Tax relief" value={v.scheme} onChange={(s) => setV((x) => ({ ...x, scheme: s }))} options={[['SEIS', 'SEIS, 50%'], ['EIS', 'EIS, 30%'], ['None', 'No relief']]} />
          <Num label="Amount you invest" value={v.amount} onChange={set('amount')} /><Picks options={[10000, 25000, 50000, 100000, 200000]} value={v.amount} onPick={set('amount')} fmt={(n) => `£${n / 1000}k`} />
          {v.scheme !== 'None' && <div className="form">
            <Num label="Income tax you’ll pay this year" value={v.taxAvailable} onChange={set('taxAvailable')} help="After other reliefs. Relief can’t be more than this." />
            <Num label={`${v.scheme} already invested this year`} value={v.allowanceUsed} onChange={set('allowanceUsed')} help={v.scheme === 'SEIS' ? 'Limit £200,000 a year.' : 'Limit £1m a year (£2m with knowledge-intensive companies).'} />
          </div>}</section>
        <section className="card col"><h2 className="s">A hypothetical exit</h2>
          <Num label="Exit value, times what you paid" value={v.multiple} onChange={set('multiple')} kind="x" /><Picks options={[0, 1, 2, 3, 5, 10]} value={v.multiple} onPick={set('multiple')} fmt={(n) => `${n}×`} />
          <div className="form"><Num label="Years until exit" value={v.years} onChange={set('years')} kind="yrs" /><Num label="Carry on gains" value={v.carryPct} onChange={set('carryPct')} kind="pct" help="From the deal’s terms. Only on gains above what you paid." /></div>
        </section>
        <section className="card col"><h2 className="s">If it fails, and the alternative</h2><div className="form">
          <label className="f">Your top rate of income tax<select value={v.lossRate} onChange={(e) => set('lossRate')(Number(e.target.value))}>{[0.45, 0.4, 0.2, 0.48, 0.42, 0].map((x) => <option key={x} value={x}>{x ? `${Math.round(x * 100)}%` : 'No loss relief'}</option>)}</select></label>
          <Num label="Savings account rate" value={v.savingsPct} onChange={set('savingsPct')} kind="pct" />
        </div></section>
      </>}
      results={<>
        <span className="note">{v.scheme === 'None' ? 'What you put in' : 'Costs you after relief'}</span><b className="rp-big">{gbp(r.cost)}</b>
        <Tiles items={[...(v.scheme !== 'None' ? [['Income tax back', gbp(r.relief), r.reliefCapped ? 'limited by your tax bill' : `${v.scheme} ${v.scheme === 'SEIS' ? '50' : '30'}%`] as [string, string, string]] : []), [`At ${v.multiple}× in ${v.years} years`, gbp(r.exitCash), r.carry ? `after ${gbp(r.carry)} carry` : 'no carry: no gain'], ['Gain on what you paid', gbp(r.gain), v.scheme !== 'None' ? `${gbp(r.gainWithRelief)} counting relief` : undefined], ['Most you could lose', gbp(r.worst), v.scheme !== 'None' || v.lossRate ? 'after loss relief' : undefined]]} />
        {r.overAllowance > 0 && <p className="rp-note warn">{gbp(r.overAllowance)} is over this year’s {v.scheme} limit and gets no relief.</p>}
        {v.scheme !== 'None' && <p className="rp-note">Held 3 years with relief kept, a gain on these shares is free of capital gains tax.</p>}
      </>}
      below={<section className="card col"><h2 className="s">Side by side</h2>
        <table className="tbl"><thead><tr><th>If…</th><th className="n">You get back</th><th className="n">After relief, you’re</th></tr></thead><tbody>
          <tr><td>The company fails</td><td className="n">{gbp(zero.lossRelief)} <span className="note">loss relief</span></td><td className="n">{gbp(-zero.worst)}</td></tr>
          <tr><td>It returns what you paid (1×)</td><td className="n">{gbp(one.exitCash)}</td><td className="n">{gbp(one.gainWithRelief)}</td></tr>
          <tr className="on"><td>It exits at {v.multiple}×</td><td className="n">{gbp(r.exitCash)}</td><td className="n">{gbp(r.gainWithRelief)}{r.annualised > -1 && v.multiple > 0 ? <span className="note"> ({pc(r.annualised, 1)} a year)</span> : null}</td></tr>
          <tr><td>You kept it in savings at {v.savingsPct}%</td><td className="n">{gbp(v.amount + r.savings)}</td><td className="n">{gbp(r.savings)} <span className="note">interest, before tax</span></td></tr>
        </tbody></table></section>} />
  );
}
