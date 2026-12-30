// Deal page infographics, drawn on the server from the company's figures. Navy shades only: gold is kept for money into a round.
import type { DealFacts } from '@/lib/db/types';
import { SPARK, sparkPath } from '@/lib/spark';
import { initials } from '@/lib/format';
import { growth } from '@/lib/facts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-03" -> "Mar 2026" (or "Mar" when short); anything else as written. */
const per = (p: string, short = false) => { const m = p.match(/^(\d{4})-(\d{2})$/); return m ? (short ? MONTHS[+m[2]! - 1]! : `${MONTHS[+m[2]! - 1]} ${m[1]}`) : p; };
const gbp = (n: number) => '£' + Math.round(n).toLocaleString('en-GB');
const SHADES = ['#0A1628', '#2E4A70', '#5D7BA3', '#93AACB', '#C2D0E3', '#E3E9F2', '#7C8BA1', '#B4BECC'];
const short = (n: number) => (n >= 1e9 ? `£${+(n / 1e9).toFixed(1)}bn` : n >= 1e6 ? `£${+(n / 1e6).toFixed(1)}m` : n >= 1e3 ? `£${Math.round(n / 1e3)}k` : `£${Math.round(n)}`);
/** A period is a forecast if it says so, or is a year after this one. */
export const isForecast = (p: string) => /(f|e|forecast|plan|target)\b/i.test(p) || (/^\d{4}$/.test(p) && +p > new Date().getFullYear());

export function KeyNumbers({ metrics }: { metrics: DealFacts['metrics'] }) {
  if (!metrics.length) return null;
  return <div className="kn">{metrics.map((m) => <div key={m.label}><b>{m.value}</b><span>{m.label}</span>{m.note && <small>{m.note}</small>}</div>)}</div>;
}

/** Columns from zero with the value on each, and forecasts hatched. */
export function RevenueColumns({ series, label }: { series: { period: string; amount: number; costs?: number }[]; label: string }) {
  if (series.length < 2) return null;
  const max = Math.max(1, ...series.map((s) => Math.max(s.amount, s.costs ?? 0)));
  const g = growth(series.filter((s) => !isForecast(s.period)));
  const anyF = series.some((s) => isForecast(s.period)), costs = series.some((s) => s.costs != null);
  const dense = series.length > 8;
  return (
    <figure className="rev" aria-label={`${label}: ${series.map((s) => `${per(s.period)} ${short(s.amount)}`).join(', ')}`}>
      {g && g > 1.05 && <p className="rev-g"><b>{g >= 10 ? Math.round(g) : g.toFixed(1)}×</b> {label.toLowerCase()} from {per(series[0]!.period)} to {per(series.filter((s) => !isForecast(s.period)).at(-1)!.period)}</p>}
      <div className={`rev-plot${dense ? ' dense' : ''}`}>{series.map((s, i) => (
        <div key={s.period + i} className={`rev-col${isForecast(s.period) ? ' f' : ''}`}>
          <span className="rev-v">{!dense || i === 0 || i === series.length - 1 ? short(s.amount) : ''}</span>
          <div className="rev-bar"><i style={{ height: `${(s.amount / max) * 100}%` }} />{s.costs != null && <em style={{ bottom: `${(s.costs / max) * 100}%` }} title={`Costs ${short(s.costs)}`} />}</div>
          <span className="rev-p">{per(s.period, true)}</span>
        </div>))}</div>
      {(anyF || costs) && <p className="legend">{costs && <span><i className="lc" />Costs each month</span>}{anyF && <span><i className="lf" />Forecast, not actual</span>}</p>}
    </figure>
  );
}

/** One bar split by how the round will be spent, with what each part is in pounds. */
export function FundsBar({ funds, round }: { funds: DealFacts['useOfFunds']; round: number }) {
  if (!funds.length) return null;
  const total = funds.reduce((a, f) => a + f.pct, 0) || 100;
  return (
    <figure className="funds" aria-label={`Use of funds: ${funds.map((f) => `${f.label} ${f.pct}%`).join(', ')}`}>
      <div className="funds-bar">{funds.map((f, i) => <i key={f.label} style={{ width: `${(f.pct / total) * 100}%`, background: SHADES[i % SHADES.length] }} title={`${f.label}: ${f.pct}%`} />)}</div>
      <ul className="funds-key">{funds.map((f, i) => <li key={f.label}><i style={{ background: SHADES[i % SHADES.length] }} /><span>{f.label}</span><b>{f.pct}%</b>{round > 0 && <small>{short((round * f.pct) / total)}</small>}</li>)}</ul>
    </figure>
  );
}

/** Total, serviceable and obtainable market as nested circles, area to scale. */
export function MarketRings({ market }: { market: NonNullable<DealFacts['market']> }) {
  const rows = ([['Total market', market.tam], ['Market they can serve', market.sam], ['Share they aim for', market.som]] as const).filter((r) => r[1]) as [string, number][];
  if (!rows.length) return null;
  const max = rows[0]![1], R = 92;
  return (
    <figure className="mkt">
      <svg viewBox="0 0 200 200" role="img" aria-label={rows.map(([l, v]) => `${l} ${short(v)}`).join(', ')}>
        {rows.map(([l, v], i) => { const r = Math.max(10, R * Math.sqrt(v / max)); return <circle key={l} cx="100" cy={200 - 8 - r} r={r} fill={SHADES[[4, 2, 0][i]!]} stroke="#fff" strokeWidth="1.5" />; })}
      </svg>
      <dl>{rows.map(([l, v], i) => <div key={l}><dt><i style={{ background: SHADES[[4, 2, 0][i]!] }} />{l}</dt><dd>{short(v)}</dd></div>)}{market.note && <p className="note">{market.note}</p>}</dl>
    </figure>
  );
}

export function Milestones({ items }: { items: DealFacts['milestones'] }) {
  if (!items.length) return null;
  return (
    <ol className="ms">{items.map((m) => (
      <li key={m.when + m.text} className={m.done ? 'ms-done' : 'ms-plan'}>
        <span className="ms-dot" aria-hidden="true" /><b>{m.when}</b><span>{m.text}</span><small>{m.done ? 'Done' : 'Planned'}</small>
      </li>))}</ol>
  );
}

export function TeamGrid({ team }: { team: DealFacts['team'] }) {
  if (!team.length) return null;
  return <ul className="team">{team.map((p) => <li key={p.name}><span className="av" aria-hidden="true">{initials(p.name)}</span><div><b>{p.name}</b><span>{p.role}</span>{p.background && <small>{p.background}</small>}</div></li>)}</ul>;
}

/** What £10,000 could cost after relief, and the most you could lose, for an additional-rate taxpayer who qualifies. */
export function ReliefIllustration({ relief, amount = 10000 }: { relief: string; amount?: number }) {
  const schemes = relief === 'SEIS/EIS' ? (['SEIS', 'EIS'] as const) : relief === 'SEIS' || relief === 'EIS' ? ([relief] as const) : [];
  if (!schemes.length) return null;
  const rows = schemes.map((s) => { const rate = s === 'SEIS' ? 0.5 : 0.3, back = amount * rate, net = amount - back, loss = net * 0.45; return { s, rate, back, net, loss, worst: net - loss }; });
  return (
    <div className="relief">{rows.map((r) => (
      <figure key={r.s} aria-label={`${r.s}: invest ${short(amount)}, income tax back ${short(r.back)}, cost after relief ${short(r.net)}, most you could lose ${short(r.worst)}`}>
        <figcaption><b>{r.s}</b>: if you invest {gbp(amount)}</figcaption>
        <div className="rl-bar"><i className="rl-back" style={{ width: `${r.rate * 100}%` }}><span>{gbp(r.back)} income tax back</span></i><i className="rl-loss" style={{ width: `${(r.loss / amount) * 100}%` }} /><i className="rl-risk" style={{ width: `${(r.worst / amount) * 100}%` }} /></div>
        <dl><div><dt>Costs you after relief</dt><dd>{gbp(r.net)}</dd></div><div><dt>If it fails, loss relief up to</dt><dd>{gbp(r.loss)}</dd></div><div><dt>Most you could lose</dt><dd>{gbp(r.worst)}</dd></div></dl>
      </figure>))}
      <p className="note">An illustration for an additional-rate (45%) taxpayer who qualifies, with income tax relief claimed and the shares held for 3 years. Relief depends on your circumstances and on the company keeping its {schemes.join(' or ')} status, and the rules can change. It isn’t advice: speak to a tax adviser.</p>
    </div>
  );
}

/** Investor Ready™ score: how the company scored on each of the 8 areas, out of 5. */
export function ReadyBars({ scores }: { scores: Record<string, number> }) {
  const rows = Object.entries(scores);
  if (!rows.length) return null;
  return <ul className="ready">{rows.map(([k, v]) => <li key={k}><span>{k}</span><div aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= v ? 'on' : ''} />)}</div><b>{v}/5</b></li>)}</ul>;
}

/** Tiny revenue line for deal cards. */
export function Spark({ series }: { series: { period: string; amount: number }[] }) {
  if (series.length < 2) return null;
  const p = sparkPath(series.map((r) => r.amount));
  return (
    <span className="spk">
      <svg viewBox={`0 0 ${SPARK.w} ${SPARK.h}`} width={SPARK.w} height={SPARK.h} aria-hidden="true">
        <path className="a" d={p.area} /><path className="l" d={p.line} /><circle cx={p.end[0].toFixed(1)} cy={p.end[1].toFixed(1)} r="3" />
      </svg>
      Revenue,<br />{`${series[0]!.period} to ${series[series.length - 1]!.period}`}
    </span>
  );
}
