'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

export type PaletteItem = { label: string; href: string; group: string; icon: string };

/** Search box in the top bar. ⌘K / Ctrl+K or "/" opens it; arrows move, Enter opens, Esc closes. */
export function CommandPalette({ items }: { items: PaletteItem[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === '/' && !typing) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (open) { setQ(''); setAt(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = items.filter((i) => words.every((w) => `${i.label} ${i.group}`.toLowerCase().includes(w))).slice(0, 14);
  const go = (i: number) => (list.current?.querySelectorAll('a')[i] as HTMLAnchorElement | undefined)?.click();
  const onKeys = (e: { key: string; preventDefault(): void }) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(hits.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(at); }
  };
  useEffect(() => { (list.current?.querySelectorAll('a')[at] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' }); }, [at]);

  return (
    <>
      <button type="button" className="kbtn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="search" size={16} />Search pages and deals<kbd>⌘K</kbd>
      </button>
      {open && (
        <div className="pal" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Search" onKeyDown={onKeys}>
            <label><Icon name="search" size={18} /><span className="sr">Search</span>
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="Type a page or a company" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={hits[at] ? `pal-${at}` : undefined} autoComplete="off" />
              <kbd>Esc</kbd></label>
            {hits.length ? (
              <ul ref={list} id="pal-list" role="listbox">
                {hits.map((h, i) => (
                  <li key={h.href + h.label} role="option" id={`pal-${i}`} aria-selected={i === at}>
                    <Link href={h.href} data-on={i === at ? '' : undefined} onMouseMove={() => setAt(i)} onClick={() => setOpen(false)}>
                      <Icon name={h.icon} size={17} />{h.label}<span>{h.group}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p>Nothing matches “{q}”. Try a company name or a page such as Portfolio.</p>}
          </div>
        </div>
      )}
    </>
  );
}
