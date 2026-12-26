'use client';
import { useState, type ReactNode } from 'react';
import { returns, type Scheme } from '@/lib/calcs';
import { dilution, spread } from '@/lib/toolCalcs';
import { useTyped, parseNum } from './calc/parts';

// The free calculators and checklists at /learn. Everything runs in the browser: nothing typed is sent or stored.
const gbp = (n: number) => `${n < 0 ? '−' : ''}£${Math.round(Math.abs(n)).toLocaleString('en-GB')}`;
const pct = (n: number) => `${(n * 100).toFixed(1).replace(/\.0$/, '')}%`;

function Field({ label, value, onChange, help, money = true }: { label: string; value: number; onChange: (n: number) => void; help?: string; money?: boolean }) {
  const fmt = (n: number) => (money ? n.toLocaleString('en-GB') : String(n));
  const [text, setText] = useTyped(value, fmt);
  return <label className="TX-f">{label}{help && <small>{help}</small>}<input inputMode="decimal" value={text} onChange={(e) => { const t = e.target.value.slice(0, 16); setText(t); onChange(parseNum(t)); }} onBlur={() => setText(fmt(value))} /></label>;
}
const Line = ({ k, v, sub, strong }: { k: ReactNode; v: string; sub?: ReactNode; strong?: boolean }) => <div className={`TX-line${strong ? ' TX-strong' : ''}`}><span>{k}{sub && <small>{sub}</small>}</span><b>{v}</b></div>;

export function RaiseTool() {
  const [v, setV] = useState({ raise: 500000, pre: 2000000, mine: 80, pool: 0 });
  const set = (k: keyof typeof v) => (n: number) => setV((x) => ({ ...x, [k]: n }));
  const r = dilution(v);
  const parts: [string, number, string][] = [['You', r.mine, 'a'], ['Other current shareholders', r.others, 'b'], ['Staff options', r.pool, 'c'], ['New investors', r.investors, 'd']];
  return (
    <div className="TX">
      <div className="TX-in">
        <Field label="How much are you raising? (£)" value={v.raise} onChange={set('raise')} />
        <Field label="Valuation before the money (£)" help="Called pre-money" value={v.pre} onChange={set('pre')} />
        <Field label="Your share now (%)" value={v.mine} onChange={(n) => set('mine')(Math.min(100, n))} money={false} />
        <Field label="New option pool (%)" help="Share of the company after the round, created before it. Put 0 if there isn’t one." value={v.pool} onChange={(n) => set('pool')(Math.min(50, n))} money={false} />
      </div>
      <div className="TX-out" aria-live="polite">
        <span className="TX-k">Your share after the round</span><b className="TX-big">{r.ok ? pct(r.mine) : '–'}</b>
        {!r.ok ? <p className="TX-warn">These numbers don’t leave anything for current shareholders. Raise less, or use a higher valuation or a smaller pool.</p> : <>
          <div className="TL-bar" role="img" aria-label={parts.map(([l, n]) => `${l} ${pct(n)}`).join(', ')}>{parts.filter(([, n]) => n > 0).map(([l, n, c]) => <i key={l} className={c} style={{ width: `${n * 100}%` }} />)}</div>
          <div className="TX-lines">
            {parts.filter(([, n]) => n > 0).map(([l, n, c]) => <Line key={l} k={<span className="TL-key"><i className={c} />{l}</span>} v={pct(n)} />)}
            <Line k="Valuation after the money" sub="Called post-money" v={gbp(r.post)} strong />
            <Line k="What your share is worth on paper" v={gbp(r.mine * r.post)} />
            {v.pool > 0 && <Line k="What the pool does to your price" sub="Your valuation before the money, less the pool" v={gbp(r.effectivePre)} />}
          </div></>}
        <p className="TX-fine">An illustration. A valuation is a price agreed for a small part of the company, not what you could sell it all for. It ignores loans or agreements that turn into shares.</p>
      </div>
    </div>
  );
}

export function ReturnsTool() {
  const [v, setV] = useState({ scheme: 'SEIS' as Scheme, amount: 10000, tax: 20000, rate: 0.4, multiple: 2 });
  const calc = (multiple: number) => returns({ scheme: v.scheme, amount: v.amount, taxAvailable: v.tax, allowanceUsed: 0, multiple, years: 5, carryPct: 0, lossRate: v.rate, savingsPct: 0 });
  const zero = calc(0), half = calc(0.5), one = calc(1), up = calc(v.multiple);
  const halfLoss = Math.max(0, half.cost - half.exitCash) * v.rate; // loss relief on what's left after relief and proceeds
  return (
    <div className="TX">
      <div className="TX-in">
        <div className="TX-seg three" role="radiogroup" aria-label="Tax relief">{([['SEIS', '50% relief'], ['EIS', '30% relief'], ['None', 'No tax relief']] as [Scheme, string][]).map(([s, l]) => <button key={s} type="button" role="radio" aria-checked={v.scheme === s} className={v.scheme === s ? 'on' : undefined} onClick={() => setV({ ...v, scheme: s })}>{s === 'None' ? 'Neither' : s}<small>{l}</small></button>)}</div>
        <Field label="How much would you invest? (£)" value={v.amount} onChange={(n) => setV({ ...v, amount: n })} />
        {v.scheme !== 'None' && <Field label="Income tax you owe this year (£)" help="Relief can’t be more than this" value={v.tax} onChange={(n) => setV({ ...v, tax: n })} />}
        <label className="TX-f">Your top rate of income tax<small>Used for loss relief</small><select value={v.rate} onChange={(e) => setV({ ...v, rate: +e.target.value })}><option value={0.2}>20%</option><option value={0.4}>40%</option><option value={0.45}>45%</option><option value={0}>I can’t use loss relief</option></select></label>
        <Field label="If it’s sold, how many times your money?" help="Made up, to show the sums. It isn’t a forecast." value={v.multiple} onChange={(n) => setV({ ...v, multiple: Math.min(100, n) })} money={false} />
      </div>
      <div className="TX-out" aria-live="polite">
        <span className="TX-k">Most you could lose</span><b className="TX-big">{gbp(zero.worst)}</b>
        <div className="TX-lines">
          <Line k="You put in" v={gbp(v.amount)} />
          {v.scheme !== 'None' && <Line k="Income tax back" v={gbp(zero.relief)} />}
          <Line k="If the company fails" sub={v.rate ? `after ${gbp(zero.lossRelief)} of loss relief` : undefined} v={gbp(-zero.worst)} strong />
          <Line k="If you get half back" sub="after loss relief" v={gbp(half.gainWithRelief + halfLoss)} />
          <Line k="If you get your money back" v={gbp(one.gainWithRelief)} />
          <Line k={`If you get ${v.multiple} times your money`} v={gbp(up.gainWithRelief)} />
        </div>
        {(zero.reliefCapped || zero.overAllowance > 0) && <p className="TX-warn">{zero.overAllowance > 0 ? `Part of this is over the yearly ${v.scheme} limit, so it gets no relief.` : 'Your tax bill is too small to use all the relief.'}</p>}
        <p className="TX-fine">The last four lines show how much better or worse off you’d be, before any fees or share of profit. Many startups never return what investors put in. {v.scheme === 'None' ? 'Capital gains tax could apply to a gain.' : 'It assumes you hold the shares for three years and keep the relief.'} Not tax or investment advice.</p>
      </div>
    </div>
  );
}

export function SpreadTool() {
  const [v, setV] = useState({ total: 20000, companies: 10, fail: 6 });
  const n = Math.max(1, Math.min(100, Math.round(v.companies))), fail = Math.min(n, Math.round(v.fail)), r = spread(v.total, n, fail);
  return (
    <div className="TX">
      <div className="TX-in">
        <Field label="How much would you invest in total? (£)" value={v.total} onChange={(x) => setV({ ...v, total: x })} />
        <Field label="Across how many companies?" value={v.companies} onChange={(x) => setV({ ...v, companies: Math.min(100, x) })} money={false} />
        <label className="TX-f">How many of them fail? {fail} of {n}<input type="range" min={0} max={n} value={fail} onChange={(e) => setV({ ...v, fail: +e.target.value })} /></label>
        <div className="TL-dots" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={i < fail ? 'x' : ''} />)}</div>
      </div>
      <div className="TX-out" aria-live="polite">
        <span className="TX-k">{r.survivors ? 'To get your money back, the rest must return' : 'If they all fail'}</span><b className="TX-big">{r.survivors ? `${r.breakEven.toFixed(1).replace(/\.0$/, '')} times` : 'You lose it all'}</b>
        <div className="TX-lines">
          <Line k="In each company" v={gbp(r.each)} />
          <Line k="Lost in the ones that fail" v={gbp(r.lost)} />
          <Line k={`What each of the other ${r.survivors} must pay you`} sub="on average, to break even" v={r.survivors ? gbp(r.each * r.breakEven) : '–'} strong />
          {r.survivors > 0 && <Line k="To double your money" sub="what the others must return, on average" v={`${(r.breakEven * 2).toFixed(1).replace(/\.0$/, '')} times`} />}
        </div>
        <p className="TX-fine">Before tax relief and fees, and assuming the ones that fail return nothing. You choose how many fail: this isn’t a forecast. Spreading your money doesn’t guarantee you’ll get it back.</p>
      </div>
    </div>
  );
}

export function Checklist({ groups, done }: { groups: { heading: string; items: string[] }[]; done: string }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const all = groups.flatMap((g) => g.items), n = all.filter((x) => on[x]).length;
  const next = groups.map((g) => ({ h: g.heading, left: g.items.filter((x) => !on[x]).length })).sort((a, b) => b.left - a.left)[0]!;
  return (
    <div className="TL-check">
      <div className="TL-score" aria-live="polite"><b>{n} of {all.length}</b><span>{n === all.length ? done : n ? `Most left to do: ${next.h}.` : 'Tick what’s true today.'}</span><div className="H-meter"><i style={{ width: `${(n / all.length) * 100}%` }} /></div>
        <button type="button" className="H-pill sm no-print" onClick={() => window.print()}>Print or save as PDF</button></div>
      <div>{groups.map((g) => <fieldset key={g.heading}><legend>{g.heading}</legend>{g.items.map((x) => <label key={x}><input type="checkbox" checked={!!on[x]} onChange={(e) => setOn({ ...on, [x]: e.target.checked })} /><span>{x}</span></label>)}</fieldset>)}</div>
    </div>
  );
}
