import type { Metadata } from 'next';
import { Home } from '@/components/HomePage';

export const metadata: Metadata = {
  title: 'How Dealflo works',
  description: 'See a sample deal, what our team checks before a deal is listed, how SEIS and EIS relief is handled, and how founders raise on Dealflo.',
  alternates: { canonical: '/how-it-works' },
};

export default function HowItWorks() {
  return <Home />;
}
