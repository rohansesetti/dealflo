'use client';
import { useEffect, useState } from 'react';

const untilTaxYearEnd = (now: Date) => {
  const y = now.getMonth() > 3 || (now.getMonth() === 3 && now.getDate() >= 6) ? now.getFullYear() + 1 : now.getFullYear();
  return { days: Math.floor((new Date(y, 3, 5, 23, 59).getTime() - now.getTime()) / 86_400_000), end: `5 April ${y}` };
};
/** Days until the tax year ends. The server's count shows first; the visitor's browser then corrects it, so a cached page is never stale. */
export function TaxClock() {
  const [{ days, end }, setT] = useState(() => untilTaxYearEnd(new Date()));
  useEffect(() => setT(untilTaxYearEnd(new Date())), []);
  return (
    <div className="H-clock">
      <div className="H-w">
        <b className="H-days" suppressHydrationWarning>{days}<span>days</span></b>
        <p suppressHydrationWarning><strong>until the tax year ends on {end}.</strong> Shares issued before then can cut this year’s income tax bill, or last year’s by carrying the relief back.</p>
        <a className="H-pill" href="#calculator">See what you’d get back</a>
      </div>
    </div>
  );
}
