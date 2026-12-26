'use client';
import { useState } from 'react';

export interface LearnGroup { id: string; name: string; line: string; guides: { slug: string; title: string; answer: string }[] }
/** Every guide by topic, with a search box that filters as you type. Works as a plain list without JavaScript. */
export function LearnList({ groups }: { groups: LearnGroup[] }) {
  const [q, setQ] = useState('');
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = groups.map((g) => ({ ...g, guides: g.guides.filter((x) => words.every((w) => `${x.title} ${x.answer}`.toLowerCase().includes(w))) })).filter((g) => g.guides.length);
  const n = shown.reduce((a, g) => a + g.guides.length, 0);
  return (
    <div className="H-guides">
      <div className="L-find"><label htmlFor="gq">Search the guides</label><input id="gq" type="search" value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} placeholder="Try “certificate” or “valuation”" /><span role="status">{words.length ? (n === 1 ? '1 guide' : `${n} guides`) : ''}</span></div>
      {!n && <p className="L-none">Nothing matches that. Try one word, or <button type="button" className="H-more" onClick={() => setQ('')}>show every guide</button>.</p>}
      {shown.map((t) => (
        <section key={t.id} id={t.id} aria-labelledby={`t-${t.id}`}>
          <div className="H-gtopic"><h3 id={`t-${t.id}`}>{t.name}</h3><p>{t.line}</p></div>
          <ul>{t.guides.map((g) => <li key={g.slug}><a href={`/guides/${g.slug}`}><b>{g.title}</b><span>{g.answer}</span></a></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
