import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';
export default function Icon() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A1628' }}><div style={{ width: 74, height: 74, background: '#C9A227', transform: 'rotate(45deg)' }} /></div>, size);
}
