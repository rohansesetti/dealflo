'use client';
import Link from 'next/link';

// Shown when a page fails. The error is already recorded for the admins; the reference lets the member point to it.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const ref = (error.digest ?? '').replace(/[^\w-]/g, '').slice(0, 40);
  return (
    <div className="card col" style={{ maxWidth: 560 }}>
      <h1 className="h2">This page didn’t load</h1>
      <p style={{ margin: 0 }}>Something went wrong on our side. The team has been told{ref ? <> (reference <code>{ref}</code>)</> : null}.</p>
      <div className="row">
        <button className="btn sm" onClick={() => reset()}>Try again</button>
        <Link className="btn sm o" href={`/support?topic=${encodeURIComponent('Something is broken')}${ref ? `&ref=${ref}` : ''}`}>Tell us what you were doing</Link>
        <Link className="btn sm o" href="/dashboard">Go to your dashboard</Link>
      </div>
    </div>
  );
}
