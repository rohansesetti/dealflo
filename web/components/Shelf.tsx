'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A titled row of deals that scrolls sideways. The arrows only appear when there is more to see. */
export function Shelf({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ start: true, end: true });
  useEffect(() => {
    const r = row.current;
    if (!r) return;
    const read = () => setAt({ start: r.scrollLeft < 8, end: r.scrollLeft + r.clientWidth > r.scrollWidth - 8 });
    read();
    r.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { r.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, []);
  const go = (n: number) => { const r = row.current; if (r) r.scrollBy({ left: n * r.clientWidth * 0.9, behavior: 'smooth' }); };
  return (
    <section className="band shelf" aria-label={title}>
      <div className="bandh">
        <div><h2 className="h2">{title}</h2>{sub && <p>{sub}</p>}</div>
        {!(at.start && at.end) && <div className="row">
          <button type="button" className="btn xs o" onClick={() => go(-1)} disabled={at.start} aria-label={`${title}: earlier deals`}>←</button>
          <button type="button" className="btn xs o" onClick={() => go(1)} disabled={at.end} aria-label={`${title}: more deals`}>→</button>
        </div>}
      </div>
      <div className="shelf-row" ref={row}>{children}</div>
    </section>
  );
}
