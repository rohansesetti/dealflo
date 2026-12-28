'use client';
import { useEffect, useState } from 'react';

/** The contents list beside a deal. It marks the section you are reading as you scroll. */
export function Contents({ items }: { items: [id: string, label: string][] }) {
  const [on, setOn] = useState(items[0]?.[0]);
  useEffect(() => {
    const read = () => {
      let now = items[0]?.[0];
      for (const [id] of items) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 160) now = id; }
      if (window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 4) now = items.at(-1)?.[0];
      setOn(now);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, [items]);
  return (
    <nav className="toc" aria-label="Deal contents">
      <b>Deal contents</b>
      {items.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={id === on ? 'location' : undefined}>{label}</a>)}
    </nav>
  );
}
