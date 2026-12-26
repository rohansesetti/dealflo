import { GUIDES, guideBySlug } from '@/lib/guides';
import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'A Dealflo guide';
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return ogImage(guideBySlug((await params).slug)?.title ?? 'Dealflo guides', 'A Dealflo guide · General information, not advice');
}
