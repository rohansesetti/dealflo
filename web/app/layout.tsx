import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Instrument_Sans, Instrument_Serif } from 'next/font/google';
import './globals.css';
import './public.css';
import { BookingDialog } from '@/components/BookingDialog';
import { Track } from '@/components/Track';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk'),
  title: 'Dealflo · Where private deals get done',
  description: 'Invest in UK private companies, from SEIS and EIS startups to growth rounds. Every deal is reviewed before it’s listed.',
};

const ui = Instrument_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap', axes: ['wdth'] });
const display = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });

export const viewport: Viewport = { themeColor: '#FFFFFF' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <body className={`${ui.variable} ${display.variable}`}>
        {children}
        <BookingDialog />
        <Track />
      </body>
    </html>
  );
}
