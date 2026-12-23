'use client';
import Link from 'next/link';

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'var(--font-ui), system-ui, sans-serif' }}>
      <div style={{ maxWidth: 480 }}>
        <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>Something went wrong</h1>
        <p style={{ margin: '0 0 16px', color: '#5B6676' }}>The team has been told{error.digest ? ` (reference ${error.digest.replace(/[^\w-]/g, '').slice(0, 40)})` : ''}. Please try again in a moment.</p>
        <button onClick={() => reset()} style={{ marginRight: 12, padding: '10px 16px', borderRadius: 8, border: 0, background: '#0A1628', color: '#fff', font: 'inherit', cursor: 'pointer' }}>Try again</button>
        <Link href="/">Go to the homepage</Link>
      </div>
    </main>
  );
}
