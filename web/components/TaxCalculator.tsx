'use client';
import { useState, type ReactNode } from 'react';
import { estimate, type ClaimYear, type Scheme } from '@/lib/tax';
import { fmtDay, gbp, today } from '@/lib/format';
import { BookButton } from './BookButton';

/** SEIS/EIS estimate with carry-back. Runs in the browser; nothing typed here is sent anywhere. */
export function TaxCalculator({ variant = 'public' }: { variant?: 'public' | 'app' }) {
  const [scheme, setScheme] = useState<Scheme>('SEIS');
  const [amount, setAmount] = useState(20000);
  const [taxLast, setTaxLast] = useState(30000);
  const [taxThis, setTaxThis] = useState(30000);
  const [claim, setClaim] = useState<ClaimYear>('best');
  const [gain, setGain] = useState(0);
  const [gainYear, setGainYear] = useState<'this' | 'last'>('this');
  const [cgtRate, setCgtRate] = useState(0.24);
  const [marginal, setMarginal] = useState(0.45);
  const [day] = useState(today);
  const r = estimate({ scheme, amount, taxThis, taxLast, claim, gain, gainYear, cgtRate, marginal }, day);
  const n = (set: (v: number) => void) => (e: { target: { value: string } }) => set(Math.max(0, Number(e.target.value) || 0));
  const Line = ({ k, v, sub, strong }: { k: ReactNode; v: string; sub?: ReactNode; strong?: boolean }) => (
    <div className={`TX-line${strong ? ' TX-strong' : ''}`}><span>{k}{sub && <small>{sub}</small>}</span><b>{v}</b></div>
  );
  return (
    <div className="TX">
      <div className="TX-in">
        <div className="TX-seg" role="radiogroup" aria-label="Scheme">
          {(['SEIS', 'EIS'] as const).map((s) => (
            <button key={s} type="button" role="radio" aria-checked={scheme === s} className={scheme === s ? 'on' : undefined} onClick={() => setScheme(s)}>
              {s}<small>{s === 'SEIS' ? '50% relief · up to £200k a year' : '30% relief · up to £1m a year'}</small>
            </button>
          ))}
        </div>
        <label className="TX-f">How much would you invest? (£)<input type="number" inputMode="numeric" min={0} step={1000} value={amount} onChange={n(setAmount)} /></label>
        <div className="TX-two">
          <label className="TX-f">Income tax for {r.lastYear} (£)<small>The bill due by 31 January</small><input type="number" inputMode="numeric" min={0} step={1000} value={taxLast} onChange={n(setTaxLast)} /></label>
          <label className="TX-f">Income tax for {r.thisYear} (£)<small>Your best estimate</small><input type="number" inputMode="numeric" min={0} step={1000} value={taxThis} onChange={n(setTaxThis)} /></label>
        </div>
        <label className="TX-f">Claim the relief against
          <select value={claim} onChange={(e) => setClaim(e.target.value as ClaimYear)}>
            <option value="best">Whatever saves most (last year first)</option>
            <option value="last">Last year, {r.lastYear} (carry back)</option>
            <option value="this">This year, {r.thisYear}</option>
          </select>
        </label>
        <details className="TX-more">
          <summary>Add a capital gain or change your tax rates</summary>
          <div className="TX-two">
            <label className="TX-f">Capital gain to shelter (£)<input type="number" inputMode="numeric" min={0} step={1000} value={gain} onChange={n(setGain)} /></label>
            <label className="TX-f">Gain made in<select value={gainYear} onChange={(e) => setGainYear(e.target.value as 'this' | 'last')}><option value="this">{r.thisYear}</option><option value="last">{r.lastYear}</option></select></label>
            <label className="TX-f">Capital gains tax rate<select value={cgtRate} onChange={(e) => setCgtRate(+e.target.value)}><option value={0.18}>18%</option><option value={0.24}>24%</option></select></label>
            <label className="TX-f">Your income tax rate<small>Used for loss relief</small><select value={marginal} onChange={(e) => setMarginal(+e.target.value)}><option value={0.2}>20%</option><option value={0.4}>40%</option><option value={0.45}>45%</option></select></label>
          </div>
        </details>
      </div>

      <div className="TX-out" aria-live="polite">
        <span className="TX-k">Income tax back</span>
        <b className="TX-big">{gbp(r.relief)}</b>
        <div className="TX-lines">
          {r.reliefLast > 0 && <Line k={`Against ${r.lastYear}`} sub="your January bill, by carrying back" v={gbp(r.reliefLast)} />}
          {r.reliefThis > 0 && <Line k={`Against ${r.thisYear}`} v={gbp(r.reliefThis)} />}
          {r.cgtSaved > 0 && <Line k="Capital gains tax you never pay" sub="SEIS reinvestment relief on half the gain" v={gbp(r.cgtSaved)} />}
          {r.cgtDeferred > 0 && <Line k="Capital gains tax put off" sub="EIS deferral: due when you sell the shares" v={gbp(r.cgtDeferred)} />}
          <Line k="Your cost after relief" v={gbp(r.netCost)} strong />
          <Line k="Most you could lose if it fails" sub="after loss relief" v={gbp(r.worst)} />
        </div>
        {r.unused > 1 && <p className="TX-warn">{gbp(r.unused)} of relief can&apos;t be used: relief is capped at the tax you paid each year and at the {scheme} limit. Try spreading it across both years.</p>}
        <p className="TX-date"><b>{r.daysLeft} days</b> until {fmtDay(r.deadline)}. Shares issued by then can reduce your {r.lastYear} bill. After that, only {r.thisYear} onwards.</p>
        {variant === 'public'
          ? <BookButton role="investor" className="L-btn L-gold TX-cta">See SEIS/EIS deals: book a call →</BookButton>
          : <a className="btn g TX-cta" href="/deals">See SEIS/EIS deals →</a>}
        <p className="TX-fine">Estimate only, not tax advice. It assumes the company and your shares qualify. You claim once the company sends your SEIS3 or EIS3 certificate, and relief is withdrawn if you sell within three years. Capital at risk: early-stage shares can lose all their value and are hard to sell.</p>
      </div>
    </div>
  );
}
