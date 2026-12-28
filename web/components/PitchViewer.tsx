'use client';
import { useRef, useState } from 'react';
import CompanyLogo from './CompanyLogo';
import type { PitchView } from '@/lib/pitches';

/** Pitch decks and videos for one deal: tabs along the top, one shown at a time. Outside players only load once chosen. */
export function PitchViewer({ company, items, start }: { company: string; items: PitchView[]; start?: string }) {
  const [on, setOn] = useState(items.some((x) => x.id === start) ? start! : items[0]!.id);
  return (
    <div className="pv">
      {items.length > 1 && <div className="pv-tabs" role="group" aria-label="Choose a deck or video">{items.map((x) => <button key={x.id} type="button" data-pitch={x.id} aria-pressed={x.id === on} onClick={() => setOn(x.id)}>{x.title}{x.locked && <span className="sr">, locked</span>}{x.locked && <Lock />}</button>)}</div>}
      {items.map((x) => <div key={x.id} data-panel={x.id} hidden={x.id !== on}><Stage x={x} company={company} active={x.id === on} /></div>)}
    </div>
  );
}

function Stage({ x, company, active }: { x: PitchView; company: string; active: boolean }) {
  const noun = x.kind === 'deck' ? 'deck' : 'video';
  if (x.locked) return <div className="pv-msg"><Lock /><b>{x.title}</b><p>Sign the NDA to {x.kind === 'deck' ? 'read this deck' : 'watch this video'}.</p><a className="btn sm g" href="#room">Go to the NDA</a></div>;
  if (x.slides?.length) return <Slides x={x} company={company} />;
  if (x.embed) return (
    <>
      <div className="video">{active && <iframe src={x.embed} title={`${company}: ${x.title}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}</div>
      {x.kind === 'deck' && <p className="src">Not showing? <a href={x.link} target="_blank" rel="noopener noreferrer">Open the deck in a new tab</a></p>}
    </>
  );
  if (x.link) return <div className="pv-msg"><b>{x.title}</b><p>This {noun} opens on the company’s own link.</p><a className="btn sm g" href={x.link} target="_blank" rel="noopener noreferrer">Open the {noun}</a></div>;
  return <div className="pv-msg"><CompanyLogo name={company} large /><b>{x.title}</b><p>This is a sample company, so there’s no video to play. Real founders’ videos play here.</p></div>;
}

function Slides({ x, company }: { x: PitchView; company: string }) {
  const row = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const slides = x.slides!;
  const go = (i: number) => row.current?.scrollTo({ left: i * row.current.clientWidth, behavior: 'smooth' });
  return (
    <div className="slides" ref={box}>
      <div className="slides-row" ref={row} tabIndex={0} role="region" aria-label={`${company} pitch deck`} onScroll={(e) => setN(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth || 1)))}>
        {slides.map((s, i) => (
          <section key={i} className={i ? 'slide' : 'slide cover'} aria-label={`Slide ${i + 1} of ${slides.length}`}>
            {!i && <CompanyLogo name={company} large />}
            <h3>{s.title}</h3>
            {s.text && <p>{s.text}</p>}
            {s.points && <dl className={s.points.length > 4 ? 'many' : undefined}>{s.points.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          </section>
        ))}
      </div>
      <div className="slides-bar">
        <button type="button" className="btn xs o" data-step="-1" disabled={n === 0} onClick={() => go(n - 1)}>Previous</button>
        <span data-count>{n + 1} of {slides.length}</span>
        <button type="button" className="btn xs o" data-step="1" disabled={n >= slides.length - 1} onClick={() => go(n + 1)}>Next</button>
        <button type="button" className="btn xs o full" data-full onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.().catch(() => {}); }}>Full screen</button>
      </div>
    </div>
  );
}

const Lock = () => <svg className="lock" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
