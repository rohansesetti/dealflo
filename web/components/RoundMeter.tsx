import { money } from '@/lib/format';

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/**
 * How full a round is. Gold is committed money, hatched gold is soft-circled, the navy tick is the minimum close.
 * The large version adds milestone ticks at 25/50/75% and a scale underneath.
 */
export function RoundMeter({ hard, soft, round, minClose = 0, size = 'sm', scale = false }: {
  hard: number; soft: number; round: number; minClose?: number; size?: 'sm' | 'lg'; scale?: boolean;
}) {
  const h = round ? clamp((hard / round) * 100) : 0;
  const s = round ? clamp(Math.min(100 - h, (soft / round) * 100)) : 0;
  const m = round && minClose > 0 && minClose < round ? clamp((minClose / round) * 100) : 0;
  const label = `${money(hard)} committed${soft ? ` and ${money(soft)} soft-circled` : ''} of ${money(round)}${m ? `, minimum close ${money(minClose)}` : ''}`;
  return (
    <div className={`rm ${size}`}>
      <div className="rm-t" role="img" aria-label={label}>
        {h > 0 && <i className="rm-h" style={{ width: `${h}%` }} />}
        {s > 0 && <i className="rm-s" style={{ width: `${s}%` }} />}
        {scale && [25, 50, 75].map((p) => <u key={p} className="rm-tk" style={{ left: `${p}%` }} aria-hidden="true" />)}
        {m > 0 && <b className="rm-min" style={{ left: `calc(${m}% - 1px)` }} title={`Minimum close ${money(minClose)}`} aria-hidden="true" />}
      </div>
      {scale && (
        <div className="rm-sc" aria-hidden="true">
          {[0, 25, 50, 75, 100].map((p) => <span key={p} className={h >= p && p > 0 ? 'on' : undefined} style={{ left: `${p}%` }}>{p === 0 ? '£0' : p === 100 ? money(round) : `${p}%`}</span>)}
        </div>
      )}
    </div>
  );
}

export function MeterKey({ min }: { min?: boolean }) {
  return (
    <div className="rm-key" aria-hidden="true">
      <span><i className="k1" />Committed</span><span><i className="k2" />Soft-circled</span>{min && <span><i className="k3" />Minimum close</span>}
    </div>
  );
}

/** Score ring, e.g. Investor Ready 32 of 40. */
export function Ring({ value, max, size = 92, sub }: { value: number; max: number; size?: number; sub?: string }) {
  const r = 40, c = 2 * Math.PI * r, f = max ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <svg className="ring" width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${value} out of ${max}`}>
      <circle className="rt" cx="50" cy="50" r={r} />
      <circle className="rv" cx="50" cy="50" r={r} strokeDasharray={`${(c * f).toFixed(1)} ${c.toFixed(1)}`} />
      <text x="50" y={sub ? 52 : 58} textAnchor="middle">{value}</text>
      {sub && <text className="sm" x="50" y="68" textAnchor="middle">{sub}</text>}
    </svg>
  );
}
