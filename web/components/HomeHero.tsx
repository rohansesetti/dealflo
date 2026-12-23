'use client';
import { useEffect, useState } from 'react';
import { BookButton } from './BookButton';
import { PhoneView } from './HomeShots';

/** The hero: one statement, the product in the middle, what to do on the right. */
export function HomeHero() {
  return (
    <section className="H-hero" aria-labelledby="hero-h">
      <div className="H-w">
        <h1 className="H-d1" id="hero-h">UK startups, checked before you see them.</h1>
        <figure className="H-hphone">
          <PhoneView />
          <figcaption className="H-cap">A sample company, to show the page. Not a real deal.</figcaption>
        </figure>
        <div className="H-hside">
          <p className="H-lede">Every company is scored and its figures checked against the deck and accounts. You invest through one SPV per round, with your SEIS or EIS relief worked out before you commit.</p>
          <div className="H-row"><BookButton role="investor" className="H-btn light">Book an investor call</BookButton><a className="H-more" href="#tax">Work out your tax relief</a></div>
          <p className="H-also">Raising? <a href="#raise">For founders</a>. Bringing deals? <a href="#earn">For dealmakers</a>.</p>
        </div>
      </div>
    </section>
  );
}

const untilTaxYearEnd = (now: Date) => {
  const y = now.getMonth() > 3 || (now.getMonth() === 3 && now.getDate() >= 6) ? now.getFullYear() + 1 : now.getFullYear();
  return { days: Math.ceil((new Date(y, 3, 5, 23, 59).getTime() - now.getTime()) / 86_400_000), end: `5 April ${y}` };
};
/** Days until the tax year ends. The server's count shows first; the visitor's browser then corrects it, so a cached page is never stale. */
export function TaxClock() {
  const [{ days, end }, setT] = useState(() => untilTaxYearEnd(new Date()));
  useEffect(() => setT(untilTaxYearEnd(new Date())), []);
  return (
    <div className="H-clock">
      <div className="H-w">
        <b className="H-days" suppressHydrationWarning>{days}<span>days</span></b>
        <p suppressHydrationWarning><strong>until the tax year ends on {end}.</strong> SEIS and EIS shares issued before then can cut this year’s income tax bill, or last year’s by carrying the relief back.</p>
        <a className="H-pill" href="#tax">See what you’d get back</a>
      </div>
    </div>
  );
}
