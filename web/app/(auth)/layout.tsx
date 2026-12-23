import type { ReactNode } from 'react';
import Link from 'next/link';
import { Instrument_Sans } from 'next/font/google';
import '../(platform)/platform.css';

const ui = Instrument_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap', axes: ['wdth'] });

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className={`auth ${ui.variable}`}>
      <div className="col" style={{ gap: 18, width: 'min(460px,100%)', alignItems: 'stretch' }}>
        <Link className="brand" href="/"><i aria-hidden="true" />Dealflo</Link>
        {children}
      </div>
    </main>
  );
}
