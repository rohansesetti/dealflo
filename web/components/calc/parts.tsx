'use client';
import { useEffect, useState, type ReactNode } from 'react';

export const gbp = (n: number) => (n < 0 ? '−' : '') + '£' + Math.round(Math.abs(n)).toLocaleString('en-GB');
export const pc = (n: number, dp = 0) => `${(n * 100).toFixed(dp)}%`;
const toNum = (v: string) => Math.max(0, Math.min(1e12, Number(v.replace(/[£,%×x\s]/g, '')) || 0));

/** Keeps what's being typed (so "1." or "0.4" survive), and follows the number when it changes from outside (a quick pick, a preset). */
export function useTyped(value: number, fmt: (n: number) => string) {
  const [text, setText] = useState(fmt(value));
  useEffect(() => { if (toNum(text) !== value) setText(fmt(value)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return [text, setText] as const;
}
export const parseNum = toNum;
/** A labelled number box: money shows £ and thousands separators; percent and multiples show their sign. */
export function Num({ label, value, onChange, kind = 'money', help, step }: { label: string; value: number; onChange: (n: number) => void; kind?: 'money' | 'pct' | 'x' | 'n' | 'yrs'; help?: string; step?: number }) {
  const fmt = (n: number) => (kind === 'money' ? (n ? Math.round(n).toLocaleString('en-GB') : '') : String(n));
  const [text, setText] = useTyped(value, fmt);
  return (
    <label className="f">{label}
      <span className="cx">{kind === 'money' && <i aria-hidden="true">£</i>}<input inputMode="decimal" value={text} step={step} onChange={(e) => { const t = e.target.value.slice(0, 20); setText(t); onChange(toNum(t)); }} onBlur={() => setText(fmt(value))} />{kind === 'pct' && <i aria-hidden="true">%</i>}{kind === 'x' && <i aria-hidden="true">×</i>}{kind === 'yrs' && <i aria-hidden="true">years</i>}</span>
      {help && <span className="note" style={{ fontWeight: 400 }}>{help}</span>}
    </label>
  );
}
/** Quick picks under a number, e.g. £10k £25k £50k. */
export function Picks<T extends number>({ options, value, onPick, fmt }: { options: T[]; value: number; onPick: (v: T) => void; fmt: (v: T) => string }) {
  return <div className="picks" role="group">{options.map((o) => <button key={o} type="button" aria-pressed={value === o} className={value === o ? 'on' : ''} onClick={() => onPick(o)}>{fmt(o)}</button>)}</div>;
}
export function Seg<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return <fieldset className="seg"><legend>{label}</legend>{options.map(([v, l]) => <label key={v} className={value === v ? 'on' : ''}><input type="radio" checked={value === v} onChange={() => onChange(v)} />{l}</label>)}</fieldset>;
}
export function Tiles({ items }: { items: [string, string, string?][] }) {
  return <div className="rp-tiles">{items.map(([k, v, s]) => <div key={k}><span>{k}</span><b>{v}</b>{s && <small>{s}</small>}</div>)}</div>;
}
export function Shell({ inputs, results, below, note }: { inputs: ReactNode; results: ReactNode; below?: ReactNode; note: string }) {
  return (
    <div className="rp calc">
      <div className="rp-top"><div className="rp-in col">{inputs}</div><aside className="rp-out col"><section className="card col rp-head" aria-live="polite">{results}<button type="button" className="btn sm o no-print" onClick={() => window.print()} style={{ alignSelf: 'flex-start' }}>Print or save as PDF</button></section></aside></div>
      {below}
      <p className="note calc-note">{note}</p>
    </div>
  );
}

/** A bare number box for tables (no label). */
export function Cell({ value, onChange, label, suffix }: { value: number; onChange: (n: number) => void; label: string; suffix?: string }) {
  const [text, setText] = useTyped(value, String);
  return <span className="cx"><input className="in" inputMode="decimal" aria-label={label} value={text} onChange={(e) => { const t = e.target.value.slice(0, 12); setText(t); onChange(toNum(t)); }} onBlur={() => setText(String(value))} style={{ width: 64 }} />{suffix && <i aria-hidden="true">{suffix}</i>}</span>;
}
