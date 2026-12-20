'use client';
import { useState } from 'react';
import { money, pct } from '@/lib/format';

/** Estimates SEIS/EIS relief and the downside if the company fails. Runs in the browser; nothing is saved. */
export function ReliefCalculator() {
  const [amount, setAmount] = useState(10000), [scheme, setScheme] = useState<'SEIS' | 'EIS'>('SEIS'), [rate, setRate] = useState(0.45);
  const a = Math.max(0, amount || 0), relief = a * (scheme === 'SEIS' ? 0.5 : 0.3), net = a - relief, loss = net * rate, worst = net - loss;
  const row = (k: string, v: number, n?: string) => <div className="row between"><span>{k}</span><b>{money(v)}{n && <span className="note"> ({n})</span>}</b></div>;
  return (
    <div className="col">
      <div className="form" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <label className="f full">Investment (£)<input type="number" min={0} step={500} value={amount} onChange={(e) => setAmount(+e.target.value)} /></label>
        <label className="f">Scheme<select value={scheme} onChange={(e) => setScheme(e.target.value as 'SEIS' | 'EIS')}><option>SEIS</option><option>EIS</option></select></label>
        <label className="f">Your income tax rate<select value={rate} onChange={(e) => setRate(+e.target.value)}><option value={0.2}>20%</option><option value={0.4}>40%</option><option value={0.45}>45%</option></select></label>
      </div>
      <div className="col" style={{ gap: 8 }} aria-live="polite">
        {row('Income tax relief', relief, pct(scheme === 'SEIS' ? 50 : 30, 0))}{row('Your net cost', net)}{row('Loss relief if it fails', loss)}{row('Most you could lose', worst, a ? `${pct((worst / a) * 100, 0)} of the investment` : undefined)}
      </div>
      <p className="note" style={{ margin: 0 }}>Estimate only, not tax advice. Gains on SEIS and EIS shares held for 3+ years are usually free of capital gains tax.</p>
    </div>
  );
}
