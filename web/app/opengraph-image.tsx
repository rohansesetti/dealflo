import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'Dealflo: private deals, checked before you see them';
export default function Image() {
  return ogImage('Private deals, checked before you see them.', 'dealflo.uk · Capital at risk');
}
