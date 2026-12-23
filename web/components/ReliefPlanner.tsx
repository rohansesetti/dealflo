'use client';
import { useMemo, useState } from 'react';
import { CGT_RATES, MARGINAL_RATES, RATE, clientSummary, plan, type PlanInput, type PlanRow, type Scheme } from '@/lib/reliefPlan';
import { savePlan } from '@/app/(platform)/partner/calculator/actions';

const gbp = (n: number) => '£' + Math.round(n).toLocaleString('en-GB');
const RATE_LABEL: Record<number, string> = { 0.45: '45%: additional rate', 0.4: '40%: higher rate', 0.2: '20%: basic rate', 0.48: '48%: Scottish top rate', 0.42: '42%: Scottish higher rate', 0.21: '21%: Scottish intermediate rate' };
let seq = 0;
const newRow = (scheme: Scheme, amount = 10000): PlanRow => ({ id: `n${Date.now()}${seq++}`, company: '', scheme, amount, year: 'auto' });

export type ClientOption = { id: string; name: string; rows: PlanRow[] };
export function ReliefPlanner({ today, firm, initial, planId, planName, clients }: { today: string; firm: string; initial: PlanInput; planId?: string; planName?: string; clients: ClientOption[] }) {
  const [p, setP] = useState<PlanInput>(initial.rows.length ? initial : { ...initial, rows: [newRow('SEIS', 20000), newRow('EIS', 30000)] });
  const r = useMemo(() => plan(p, today), [p, today]);
  const sum = useMemo(() => clientSummary(p, r, firm, today), [p, r, firm, today]);
  const [copied, setCopied] = useState(false);
  const set = <K extends keyof PlanInput>(k: K, v: PlanInput[K]) => setP((x) => ({ ...x, [k]: v }));
  const setRow = (id: string, patch: Partial<PlanRow>) => setP((x) => ({ ...x, rows: x.rows.map((rw) => (rw.id === id ? { ...rw, ...patch } : rw)) }));
  const money = (v: string) => Math.max(0, Math.min(1e9, Math.round(Number(v.replace(/[£,\s]/g, '')) || 0)));
  const copy = async () => {
    const text = [sum.title, '', ...sum.lines, '', 'The investments:', ...r.rows.map((x) => `- ${x.company || x.scheme + ' company'}: ${gbp(x.amount)} (${x.scheme}), relief ${gbp(x.relief)}`), '', 'Next steps:', ...sum.steps.map((s, i) => `${i + 1}. ${s}`), '', ...sum.caveats].join('\n');
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* clipboard blocked: the printed version still works */ }
  };
  const noTax = !p.taxThis && !p.taxLast;
  const bar = (used: number, of: number) => (of ? Math.min(100, (used / of) * 100) : 0);
  return (
    <div className="rp">
      <div className="rp-top">
      <div className="rp-in col">
        <section className="card col">
          <h2 className="s">Client</h2>
          <div className="form">
            <label className="f">Client’s name (shown on their summary)<input value={p.client} maxLength={80} onChange={(e) => set('client', e.target.value)} placeholder="e.g. Hannah Brooks" /></label>
            {clients.length > 0 && <label className="f">Start from their Dealflo investments<select defaultValue="" onChange={(e) => { const c = clients.find((x) => x.id === e.target.value); if (c) setP((x) => ({ ...x, client: c.name, rows: c.rows.length ? c.rows : x.rows })); }}><option value="">Choose a client who shares with you</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.rows.length} investment{c.rows.length === 1 ? '' : 's'})</option>)}</select></label>}
          </div>
        </section>
        <section className="card col">
          <h2 className="s">Income tax</h2>
          <p className="note" style={{ margin: 0 }}>The income tax due for each year after other reliefs: the figure relief can reduce to nil.</p>
          <div className="form">
            <label className="f">{r.thisYear} (this year, estimate)<input inputMode="numeric" value={p.taxThis ? p.taxThis.toLocaleString('en-GB') : ''} onChange={(e) => set('taxThis', money(e.target.value))} placeholder="£0" /></label>
            <label className="f">{r.lastYear} (last year, for carry back)<input inputMode="numeric" value={p.taxLast ? p.taxLast.toLocaleString('en-GB') : ''} onChange={(e) => set('taxLast', money(e.target.value))} placeholder="£0" /></label>
            <label className="f full">Top rate of income tax (for loss relief if a company fails)<select value={p.marginal} onChange={(e) => set('marginal', Number(e.target.value))}>{MARGINAL_RATES.slice().sort((a, b) => b - a).map((m) => <option key={m} value={m}>{RATE_LABEL[m]}</option>)}</select></label>
          </div>
        </section>
        <section className="card col">
          <div className="row between"><h2 className="s">Investments</h2><span className="row"><button type="button" className="btn xs o" onClick={() => set('rows', [...p.rows, newRow('SEIS')])}>Add SEIS</button><button type="button" className="btn xs o" onClick={() => set('rows', [...p.rows, newRow('EIS')])}>Add EIS</button></span></div>
          {p.rows.map((x) => { const out = r.rows.find((y) => y.id === x.id); return (
            <div key={x.id} className="rp-row">
              <input className="in" aria-label="Company" placeholder="Company (optional)" value={x.company} maxLength={80} onChange={(e) => setRow(x.id, { company: e.target.value })} />
              <select className="in" aria-label="Scheme" value={x.scheme} onChange={(e) => setRow(x.id, { scheme: e.target.value as Scheme, kic: false })}><option value="SEIS">SEIS (50%)</option><option value="EIS">EIS (30%)</option></select>
              <input className="in" aria-label="Amount" inputMode="numeric" value={x.amount ? x.amount.toLocaleString('en-GB') : ''} onChange={(e) => setRow(x.id, { amount: money(e.target.value) })} placeholder="£" />
              <select className="in" aria-label="Tax year" value={x.year} onChange={(e) => setRow(x.id, { year: e.target.value as PlanRow['year'] })}><option value="auto">Best year</option><option value="this">{r.thisYear}</option><option value="last">{r.lastYear} (carry back)</option></select>
              <button type="button" className="btn xs o" aria-label="Remove" onClick={() => set('rows', p.rows.filter((y) => y.id !== x.id))}>✕</button>
              <span className="rp-row-out note">{out ? <>{out.amtLast && out.amtThis ? `${gbp(out.amtLast)} carried back, ${gbp(out.amtThis)} this year` : out.amtLast ? `All carried back to ${r.lastYear}` : `All in ${r.thisYear}`}{out.overCap ? `, ${gbp(out.overCap)} over the limit` : ''} · relief <b>{gbp(out.relief)}</b></> : ''}
                {x.scheme === 'EIS' && <label className="check" style={{ display: 'inline-flex', marginLeft: 10 }}><input type="checkbox" checked={!!x.kic} onChange={(e) => setRow(x.id, { kic: e.target.checked })} /><span>Knowledge-intensive</span></label>}</span>
            </div>); })}
          {!p.rows.length && <p className="note" style={{ margin: 0 }}>Add an SEIS or EIS investment.</p>}
          <p className="note" style={{ margin: 0 }}>“Best year” carries back as much as last year’s tax can absorb, SEIS first, then uses this year.</p>
        </section>
        <section className="card col">
          <h2 className="s">Capital gain to shelter (optional)</h2>
          <div className="form">
            <label className="f">Gain<input inputMode="numeric" value={p.gain ? p.gain.toLocaleString('en-GB') : ''} onChange={(e) => set('gain', money(e.target.value))} placeholder="£0" /></label>
            <label className="f">Made in<select value={p.gainYear} onChange={(e) => set('gainYear', e.target.value as 'this' | 'last')}><option value="this">{r.thisYear}</option><option value="last">{r.lastYear}</option></select></label>
            <label className="f">Capital gains tax rate<select value={p.cgtRate} onChange={(e) => set('cgtRate', Number(e.target.value))}>{CGT_RATES.slice().reverse().map((c) => <option key={c} value={c}>{Math.round(c * 100)}%</option>)}</select></label>
          </div>
          <p className="note" style={{ margin: 0 }}>SEIS reinvestment relief exempts half of a gain matched by SEIS shares relieved in the same year. EIS defers a gain made up to 3 years before or 1 year after the investment.</p>
        </section>
      </div>

      <aside className="rp-out col">
        <section className="card col rp-head">
          <span className="note">Income tax back</span>
          <b className="rp-big">{noTax ? '—' : gbp(r.relief)}</b>
          {noTax && <p className="rp-note">Start with the client’s income tax for {r.thisYear} and {r.lastYear}: relief can only reduce tax they actually pay.</p>}
          <div className="rp-tiles">
            <div><span>Invested</span><b>{gbp(r.amount)}</b></div>
            <div><span>Cost after relief</span><b>{gbp(r.net)}</b></div>
            {(r.cgtSaved > 0 || r.cgtDeferred > 0) && <div><span>Capital gains tax {r.cgtSaved ? 'saved' : 'put off'}</span><b>{gbp(r.cgtSaved || r.cgtDeferred)}</b>{r.cgtSaved > 0 && r.cgtDeferred > 0 && <small>plus {gbp(r.cgtDeferred)} put off</small>}</div>}
            <div><span>Most that could be lost</span><b>{gbp(r.worst)}</b><small>after loss relief</small></div>
          </div>
          {([r.years.last, r.years.this] as const).map((y) => (
            <div key={y.label} className="rp-year">
              <div className="row between"><b>{y.label}</b><span className="note">{gbp(y.relief)} of {gbp(y.liability)} tax{y.unused ? `, ${gbp(y.unused)} wasted` : ''}</span></div>
              <div className="rp-bar" role="img" aria-label={`${y.label}: relief ${gbp(y.relief)} of ${gbp(y.liability)} tax`}><i style={{ width: `${bar(y.relief, y.liability)}%` }} />{y.unused > 0 && <em />}</div>
            </div>))}
          {!noTax && r.notes.map((n) => <p key={n.text} className={`rp-note ${n.tone}`}>{n.text}</p>)}
          <form action={savePlan} className="row" style={{ marginTop: 4 }}>
            <input type="hidden" name="back" value="/partner/calculator" /><input type="hidden" name="json" value={JSON.stringify(p)} />{planId && <input type="hidden" name="planId" value={planId} />}
            <input className="in" name="name" defaultValue={planName ?? ''} placeholder="Name this plan" aria-label="Plan name" maxLength={80} style={{ flex: '1 1 140px' }} />
            <button className="btn sm">{planId ? 'Save changes' : 'Save plan'}</button>
          </form>
        </section>
      </aside>
      </div>

      {noTax ? <section className="card col rp-sum"><p className="note" style={{ margin: 0 }}>Add the client’s income tax for each year and the summary for them appears here, ready to print or copy.</p></section> :
      <section className="card col rp-sum print-area" aria-label="Client summary">
        <div className="row between no-print"><h2 className="s">Summary for your client</h2><span className="row"><button type="button" className="btn sm o" onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button><button type="button" className="btn sm" onClick={() => window.print()}>Print or save as PDF</button></span></div>
        <h3 className="rp-title">{sum.title}</h3>
        <div className="rp-key">
          <div><span>You invest</span><b>{gbp(r.amount)}</b></div>
          <div><span>Income tax back</span><b>{gbp(r.relief)}</b></div>
          {r.cgtSaved > 0 && <div><span>Capital gains tax saved</span><b>{gbp(r.cgtSaved)}</b></div>}
          <div><span>Cost after relief</span><b>{gbp(r.net)}</b></div>
          <div><span>Most you could lose</span><b>{gbp(r.worst)}</b></div>
        </div>
        {sum.lines.map((l) => <p key={l} className="rp-p">{l}</p>)}
        <table className="tbl"><thead><tr><th>Company</th><th>Scheme</th><th className="n">Invest</th><th>Tax year</th><th className="n">Relief</th><th className="n">Cost after relief</th></tr></thead>
          <tbody>{r.rows.map((x) => <tr key={x.id}><td>{x.company || '—'}</td><td>{x.scheme} ({Math.round(RATE[x.scheme] * 100)}%)</td><td className="n">{gbp(x.amount)}</td><td>{x.amtLast && x.amtThis ? `${r.lastYear} and ${r.thisYear}` : x.amtLast ? r.lastYear : r.thisYear}</td><td className="n">{gbp(x.relief)}</td><td className="n">{gbp(x.net)}</td></tr>)}</tbody></table>
        <h4 className="rp-h4">What happens next</h4>
        <ol className="rp-steps">{sum.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        {sum.caveats.map((c) => <p key={c} className="note" style={{ margin: 0 }}>{c}</p>)}
      </section>}
    </div>
  );
}
