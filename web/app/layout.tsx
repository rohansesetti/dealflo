import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './landing.css';
import './globals.css';
import { BookingDialog } from '@/components/BookingDialog';

export const metadata: Metadata = {
  title: 'Dealflo · Where private deals get done',
  description: 'The investment platform for UK startups. Founders get reviewed and written up as a memo. Investors only see deals that pass.',
};

export const viewport: Viewport = { themeColor: '#07101F' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        {children}
        <BookingDialog />
      </body>
    </html>
  );
}
