'use client';
import { useState } from 'react';

const gbp = (n: number) => '£' + Math.round(n).toLocaleString('en-GB');

/** What a dealmaker could earn a month from introductions that close. Illustration only: nothing leaves the page. */
export function DealmakerCalculator() {
  const [deals, setDeals] = useState(2);
  const [fee, setFee] = useState(2000);
  const [share, setShare] = useState(33);
  const per = (n: number) => n * Math.max(0, fee) * Math.max(0, Math.min(100, share)) / 100;
  const month = per(deals);

  return (
    <div className="M-dmc">
      <div className="M-dmin">
        <label className="M-dmf"><span>Deals you bring that close each month <b>{deals}</b></span>
          <input type="range" min={1} max={10} step={1} value={deals} onChange={(e) => setDeals(Number(e.target.value))} aria-valuetext={`${deals} deals a month`} /></label>
        <label className="M-dmf"><span>Average fee on each deal</span>
          <span className="M-dmx"><i aria-hidden="true">£</i><input type="number" inputMode="numeric" min={0} step={100} value={fee} onChange={(e) => setFee(Number(e.target.value) || 0)} /></span></label>
        <label className="M-dmf"><span>Your share of that fee</span>
          <span className="M-dmx"><input type="number" inputMode="numeric" min={0} max={100} step={1} value={share} onChange={(e) => setShare(Number(e.target.value) || 0)} /><i aria-hidden="true">%</i></span></label>
        <p className="M-dmnote">An illustration, not a promise. You earn when a round you brought closes, and your share is set out in your dealmaker agreement.</p>
      </div>
      <div className="M-dmout" aria-live="polite">
        <span>You could earn</span>
        <b>{gbp(month)}</b>
        <small>a month, or {gbp(month * 12)} a year</small>
        <table>
          <caption className="sr">Monthly earnings by deals closed</caption>
          <thead><tr><th scope="col">Deals a month</th><th scope="col">Per month</th><th scope="col">Per year</th></tr></thead>
          <tbody>{[1, 2, 4, 8].map((n) => <tr key={n} className={n === deals ? 'on' : undefined}><td>{n}</td><td>{gbp(per(n))}</td><td>{gbp(per(n) * 12)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
