import type { ReactNode } from 'react';
import Link from 'next/link';
import '../(platform)/platform.css';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <div className="col" style={{ gap: 18, width: 'min(460px,100%)', alignItems: 'stretch' }}>
        <Link className="brand" href="/"><i aria-hidden="true" />Dealflo</Link>
        {children}
      </div>
    </main>
  );
}
