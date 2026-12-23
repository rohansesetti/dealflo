import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Instrument_Sans, Instrument_Serif } from 'next/font/google';
import './landing.css';
import './globals.css';
import './home.css';
import { BookingDialog } from '@/components/BookingDialog';
import { Track } from '@/components/Track';

export const metadata: Metadata = {
  title: 'Dealflo · Where private deals get done',
  description: 'The investment platform for UK startups. Founders get reviewed and written up as a memo. Investors only see deals that pass.',
};

const ui = Instrument_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap', axes: ['wdth'] });
const display = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });

export const viewport: Viewport = { themeColor: '#FFFFFF' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body className={`${ui.variable} ${display.variable}`}>
        {children}
        <BookingDialog />
        <Track />
      </body>
    </html>
  );
}
