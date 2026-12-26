import type { MetadataRoute } from 'next';
import { GUIDES } from '@/lib/guides';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...['', '/for/investors', '/for/founders', '/for/partners', '/seis', '/guides', '/for/advisors', '/for/students'].map((p) => ({ url: `${SITE}${p}` })),
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.checked })),
  ];
}
