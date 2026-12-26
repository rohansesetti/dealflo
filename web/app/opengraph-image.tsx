import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'Dealflo: where private deals get done';
export default function Image() {
  return ogImage('Where private deals get done.', 'dealflo.uk · Capital at risk');
}
