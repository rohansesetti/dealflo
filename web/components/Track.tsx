'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Counts a page view without cookies or identifiers: just the page, and the campaign tag or referring site.
export function Track() {
  const path = usePathname();
  useEffect(() => {
    try {
      const s = new URLSearchParams(window.location.search).get('utm_source') ?? '';
      fetch('/api/track', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ p: path, r: document.referrer, s }) }).catch(() => {});
    } catch { /* counting must never affect the page */ }
  }, [path]);
  return null;
}
