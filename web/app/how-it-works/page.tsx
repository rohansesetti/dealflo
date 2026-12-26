import type { Metadata } from 'next';
import { HowItWorks } from '@/components/HowItWorks';

export const metadata: Metadata = {
  title: 'How Dealflo works',
  description: 'See a sample deal, what our team checks before a deal is listed, how SEIS and EIS relief is handled, and how founders raise on Dealflo.',
  alternates: { canonical: '/how-it-works' },
};

export default function Page() {
  return <HowItWorks />;
}
