'use client';
import { useEffect, useRef, useState } from 'react';

export type Bubble = { id: string; mine: boolean; text: string; at: string; read: boolean };

/** Site paths in a message (e.g. /deals/abc) become links; everything else stays plain text. */
const withLinks = (t: string, mine: boolean) => t.split(/(\/deals\/[\w-]+)/g).map((part, i) => /^\/deals\/[\w-]+$/.test(part)
  ? <a key={i} href={part} style={{ color: mine ? '#fff' : undefined }}>Open the deal</a> : part);

const when = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return d.toLocaleString('en-GB', same ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

/** One conversation. Checks for new messages every few seconds while the tab is open and visible. */
export function LiveThread({ withId, initial, earlier }: { withId: string; initial: Bubble[]; earlier?: string }) {
  const [items, setItems] = useState(initial);
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(initial.at(-1)?.at ?? new Date(0).toISOString());

  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, []);

  useEffect(() => {
    let stop = false, busy = false;
    const tick = async () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const r = await fetch(`/api/messages?with=${encodeURIComponent(withId)}&after=${encodeURIComponent(last.current ?? "")}`, { cache: 'no-store' });
        if (!r.ok) return;
        const j = (await r.json()) as { items: Bubble[] };
        if (stop || !j.items.length) return;
        last.current = j.items.at(-1)!.at;
        const b = box.current, atEnd = !b || b.scrollHeight - b.scrollTop - b.clientHeight < 80;
        setItems((cur) => { const seen = new Set(cur.map((x) => x.id)); return [...cur, ...j.items.filter((x) => !seen.has(x.id))]; });
        if (atEnd) requestAnimationFrame(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; });
      } catch { /* offline: try again next tick */ } finally { busy = false; }
    };
    const t = setInterval(tick, 4000);
    const onShow = () => { if (document.visibilityState === 'visible') void tick(); };
    document.addEventListener('visibilitychange', onShow);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', onShow); };
  }, [withId]);

  const lastMine = [...items].reverse().find((x) => x.mine);
  return (
    <div ref={box} className="col" role="log" aria-live="polite" aria-label="Conversation" style={{ gap: 10, maxHeight: 480, overflow: 'auto', paddingRight: 4 }}>
      {earlier && <a className="note" href={earlier} style={{ alignSelf: 'center' }}>Show earlier messages</a>}
      {items.map((m) => (
        <div key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '80%', padding: '9px 12px', borderRadius: 12, background: m.mine ? 'var(--ink)' : 'var(--soft)', color: m.mine ? '#fff' : undefined, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {withLinks(m.text, m.mine)}
          <div className="note" style={{ color: m.mine ? '#AEB7C6' : undefined, fontSize: 12 }}>{when(m.at)}{m === lastMine && m.read ? ' · Seen' : ''}</div>
        </div>
      ))}
    </div>
  );
}
