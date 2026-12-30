import type { Deal, Pitch, PitchSlide } from './db/types';
import { embedUrl } from './modules';

export const MAX_PITCHES = 8;

/** Viewer address for a deck shared from Google Slides, Google Drive or Canva; empty if that service can't be shown in a page. */
export function deckEmbedUrl(url: string): string {
  const pub = url.match(/^https:\/\/docs\.google\.com\/presentation\/d\/e\/([\w-]{20,120})\//); if (pub) return `https://docs.google.com/presentation/d/e/${pub[1]}/embed`;
  const s = url.match(/^https:\/\/docs\.google\.com\/presentation\/d\/([\w-]{20,120})(?:\/|$)/); if (s) return `https://docs.google.com/presentation/d/${s[1]}/embed`;
  const g = url.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]{20,120})(?:\/|$)/); if (g) return `https://drive.google.com/file/d/${g[1]}/preview`;
  const c = url.match(/^https:\/\/www\.canva\.com\/design\/([\w-]{6,40})\/([\w-]{6,60})\/view/); if (c) return `https://www.canva.com/design/${c[1]}/${c[2]}/view?embed`;
  return '';
}

/** Everything a company has shared to pitch itself. Deals saved before decks were added keep their one video. */
export const pitchesOf = (d: Deal): Pitch[] => d.pitches ?? (d.video ? [{ id: 'video', kind: 'video', title: 'Founder pitch', url: d.video }] : []);

/** What one person may see of a pitch. A locked one carries its title only: never the link or the slides. */
export type PitchView = { id: string; kind: Pitch['kind']; title: string; locked: boolean; embed?: string; link?: string; slides?: PitchSlide[]; sample?: boolean };
export function pitchViews(d: Deal, open: boolean): PitchView[] {
  return pitchesOf(d).map((p) => {
    const base = { id: p.id, kind: p.kind, title: p.title };
    if (p.nda && !open) return { ...base, locked: true };
    return { ...base, locked: false, embed: p.url ? (p.kind === 'video' ? embedUrl(p.url) : deckEmbedUrl(p.url)) || undefined : undefined, link: p.url, slides: p.slides, sample: !p.url };
  });
}
