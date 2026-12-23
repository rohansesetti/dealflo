'use client';
import { useState } from 'react';
import { analyse, readGains, type Result } from '@/lib/gains';

const gbp = (n: number) => '£' + Math.round(n).toLocaleString('en-GB');
const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const SAMPLE = 'client,date of gain,gain,asset\nClient A,14/03/2024,180000,Sale of company shares\nClient B,02/09/2025,62000,Buy-to-let flat\nClient C,20/11/2022,95000,Shares';

/** Runs entirely in the browser: nothing typed or uploaded here is sent to Dealflo. */
export function GainsFinder({ todayIso }: { todayIso: string }) {
  const [text, setText] = useState('');
  const [out, setOut] = useState<{ rows: Result[]; skipped: number; error?: string } | null>(null);
  const run = (csv: string) => { const r = readGains(csv); setOut({ ...r, rows: r.rows.map((g) => analyse(g, todayIso)).sort((a, b) => a.soonest - b.soonest) }); };
  const file = async (f?: File | null) => { if (!f) return; const t = await f.text(); setText(t); run(t); };
  const open = out?.rows.filter((r) => r.eisOpen || r.seisOpen) ?? [];
  const exportCsv = () => {
    const lines = ['Client,Gain date,Gain,Asset,EIS deferral until,SEIS reinvestment until', ...open.map((r) => [r.client, r.date, r.amount, r.asset, r.eisOpen ? r.eisBy : 'Closed', r.seisOpen ? r.seisBy : 'Closed'].map((c) => { const s = String(c); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : /^[=+\-@]/.test(s) ? `'${s}` : s; }).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'gains-finder.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="col" style={{ gap: 20 }}>
      <div className="card col">
        <p className="note" style={{ margin: 0 }}>Paste or upload a spreadsheet of clients with capital gains: one row per gain, with columns for the client, the date of the gain and the amount. Use initials or your own client references if you prefer. <b>This runs on your computer; nothing is sent to Dealflo.</b></p>
        <label className="f">Client gains (CSV)<textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder={SAMPLE} spellCheck={false} style={{ fontFamily: 'inherit' }} /></label>
        <div className="row">
          <button type="button" className="btn" onClick={() => run(text)} disabled={!text.trim()}>Find opportunities</button>
          <label className="btn o" style={{ cursor: 'pointer' }}>Upload CSV<input type="file" accept=".csv,text/csv" hidden onChange={(e) => file(e.target.files?.[0])} /></label>
          <button type="button" className="btn o" onClick={() => { setText(SAMPLE); run(SAMPLE); }}>Try an example</button>
        </div>
      </div>
      {out?.error && <p className="flash bad" role="alert">{out.error}</p>}
      {out && !out.error && (
        <section className="col" aria-live="polite">
          <div className="row between"><h2 className="s">{open.length} of {out.rows.length} gains can still be used{out.skipped ? <span className="note" style={{ fontWeight: 400 }}>, {out.skipped} rows skipped (no date or amount)</span> : null}</h2>{open.length > 0 && <button type="button" className="btn sm o" onClick={exportCsv}>Download list</button>}</div>
          <div className="scroll"><table className="tbl">
            <thead><tr><th>Client</th><th>Gain</th><th>EIS deferral</th><th>SEIS reinvestment</th></tr></thead>
            <tbody>{out.rows.map((r, i) => (
              <tr key={i}>
                <td data-label="Client"><b>{r.client}</b>{r.asset && <div className="note">{r.asset}</div>}</td>
                <td data-label="Gain">{gbp(r.amount)}<div className="note">{day(r.date)}</div></td>
                <td data-label="EIS deferral">{r.eisOpen ? <><span className={`chip ${r.eisLeft < 120 ? 'bad' : 'ok'}`}>{r.eisLeft} days left</span><div className="note">Invest by {day(r.eisBy)} to defer the whole gain</div></> : <span className="note">Window closed {day(r.eisBy)}</span>}</td>
                <td data-label="SEIS reinvestment">{r.seisOpen ? <><span className={`chip ${r.seisLeft < 120 ? 'bad' : 'gold'}`}>{r.seisLeft} days left</span><div className="note">Up to half of the gain reinvested is exempt, by {day(r.seisBy)}</div></> : <span className="note">Not available</span>}</td>
              </tr>))}</tbody>
          </table></div>
          <p className="note" style={{ margin: 0 }}>A guide, not advice. EIS deferral needs shares issued within one year before and three years after the gain; SEIS reinvestment needs shares issued in the tax year of the gain or the next one, carried back. Check each client&apos;s position before acting.</p>
        </section>
      )}
    </div>
  );
}
