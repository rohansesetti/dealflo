import { STEP, nextStep, stepsFor } from '@/lib/closing';
import type { Commit } from '@/lib/db/types';
import { fmtDay } from '@/lib/format';

/** An investor's progress on one commitment, from committing to the tax certificate. */
export function ClosingTrack({ c, relief }: { c: Commit; relief: boolean }) {
  const next = nextStep(c, relief);
  return (
    <div className="ctrack">
      <ol>
        <li className="done"><b>Committed</b><span>{fmtDay(c.createdAt)}</span></li>
        {stepsFor(relief).map((s) => <li key={s} className={c[s] ? 'done' : s === next ? 'now' : ''}><b>{STEP[s].label}</b><span>{c[s] ? fmtDay(s === 'issued' && c.issuedOn ? c.issuedOn : c.stepAt?.[s] ?? '') || 'Done' : s === next ? 'Next' : ''}</span></li>)}
      </ol>
      <p className="note" style={{ margin: 0 }}>{next ? STEP[next].next : 'Everything is done. Hold on to your documents.'}</p>
    </div>
  );
}
