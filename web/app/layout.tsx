import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Instrument_Sans } from 'next/font/google';
import './landing.css';
import './globals.css';
import { BookingDialog } from '@/components/BookingDialog';

export const metadata: Metadata = {
  title: 'Dealflo · Where private deals get done',
  description: 'The investment platform for UK startups. Founders get reviewed and written up as a memo. Investors only see deals that pass.',
};

const ui = Instrument_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap', axes: ['wdth'] });

export const viewport: Viewport = { themeColor: '#07101F' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body className={ui.variable}>
        {children}
        <BookingDialog />
      </body>
    </html>
  );
}
