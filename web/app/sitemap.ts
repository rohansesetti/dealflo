import type { MetadataRoute } from 'next';
import { GUIDES } from '@/lib/guides';
import { TOOLS } from '@/lib/tools';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk').replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...['', '/how-it-works', '/for/investors', '/for/founders', '/for/partners', '/seis', '/learn', ...TOOLS.filter((t) => t.href.startsWith('/learn/')).map((t) => t.href), '/for/advisors', '/for/students'].map((p) => ({ url: `${SITE}${p}` })),
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.checked })),
  ];
}
