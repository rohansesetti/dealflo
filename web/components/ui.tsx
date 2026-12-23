import type { ReactNode } from 'react';
import { Icon } from './Icon';

// Small server-rendered building blocks shared by every platform page.
export const PageHeader = ({ title, sub, icon, eye, children }: { title: string; sub?: string; icon?: string; eye?: string; children?: ReactNode }) => (
  <header className="ph">
    <div className="phi">{icon && <span className="ic gold"><Icon name={icon} size={20} /></span>}
      <div className="col" style={{ gap: 0 }}>{eye && <span className="eye" style={{ marginBottom: 10 }}>{eye}</span>}<h1>{title}</h1>{sub && <p>{sub}</p>}</div></div>
    {children && <div className="row">{children}</div>}
  </header>
);
export const Stats = ({ items }: { items: [string, ReactNode, ('ok' | 'bad' | 'gold' | '')?, string?][] }) => (
  <div className="stats">{items.map(([k, v, c, ic]) => <div key={k}><div className="st"><span>{k}</span>{ic && <Icon name={ic} size={17} />}</div><b className={c || undefined}>{v}</b></div>)}</div>
);
export const Card = ({ title, aside, icon, children, id, className }: { title?: string; aside?: ReactNode; icon?: string; children: ReactNode; id?: string; className?: string }) => (
  <section className={`card col${className ? ' ' + className : ''}`} id={id}>{(title || aside) && <div className="row between"><div className="ch">{icon && <span className="ic sm"><Icon name={icon} size={16} /></span>}<h2 className="s">{title}</h2></div>{aside}</div>}{children}</section>
);
export const Chip = ({ tone, children }: { tone?: 'ok' | 'bad' | 'gold' | 'blue' | 'ink' | ''; children: ReactNode }) => <span className={`chip${tone ? ' ' + tone : ''}`}>{children}</span>;
export const Meter = ({ value, gold }: { value: number; gold?: boolean }) => <div className="meter" role="img" aria-label={`${Math.round(value)}%`}><i style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: gold ? 'var(--gold)' : undefined }} /></div>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export function Bars({ rows, fmt = (v: number) => String(v) }: { rows: [string, number][]; fmt?: (v: number) => string }) {
  if (!rows.length) return <p className="note">No data yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <div className="bars">{rows.map(([l, v]) => <div className="bar" key={l}><span title={l}>{l}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><b>{fmt(v)}</b></div>)}</div>;
}
/** Plain line chart: one line, a faint fill and a dotted start level. Green when up, red when down. */
export function LineChart({ points, label }: { points: [string, number][]; label: string }) {
  if (points.length < 2) return null;
  const W = 600, H = 190, v = points.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
  const xy = v.map((y, i) => [(i / (v.length - 1)) * W, hi === lo ? H / 2 : 8 + (1 - (y - lo) / span) * (H - 16)] as const);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const up = v[v.length - 1]! >= v[0]!, c = up ? 'var(--up)' : 'var(--down)';
  return (
    <div>
      <svg className="line" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
        <line x1="0" x2={W} y1={xy[0]![1]} y2={xy[0]![1]} stroke="#C7C7CC" strokeWidth="1.5" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
        <polygon points={`0,${H} ${line} ${W},${H}`} fill={c} opacity=".07" />
        <polyline points={line} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="lineax"><span>{points[0]![0]}</span><span>{points[points.length - 1]![0]}</span></div>
    </div>
  );
}
export function Table({ head, rows, empty = 'Nothing here yet.' }: { head: string[]; rows: ReactNode[][]; empty?: ReactNode }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="scroll"><table className="tbl"><thead><tr>{head.map((h) => <th key={h} className={h.startsWith('#') ? 'n' : undefined}>{h.replace(/^#/, '')}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={head[j]?.startsWith('#') ? 'n' : undefined} data-label={head[j]?.replace(/^#/, '')}>{c}</td>)}</tr>)}</tbody></table></div>
  );
}
/** Shows ?ok= or ?error= messages that actions send back. */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const ok = typeof sp.ok === 'string' ? sp.ok : '', err = typeof sp.error === 'string' ? sp.error : '';
  if (!ok && !err) return null;
  return <p className={`flash ${err ? 'bad' : 'ok'}`} role={err ? 'alert' : 'status'}>{(err || ok).slice(0, 300)}</p>;
}
/** Hidden field telling an action which page to come back to. */
export const Back = ({ to }: { to: string }) => <input type="hidden" name="back" value={to} />;
export const Hidden = ({ name, value }: { name: string; value: string }) => <input type="hidden" name={name} value={value} />;
