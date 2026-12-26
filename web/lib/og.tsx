import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// The picture shown when a page is shared on LinkedIn, WhatsApp, Slack and so on.
export const ogSize = { width: 1200, height: 630 };
export async function ogImage(title: string, label: string) {
  const font = await readFile(join(process.cwd(), 'assets/InstrumentSans-Medium.ttf'));
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '72px 80px', background: '#0A1628', color: '#fff', fontFamily: 'Instrument Sans' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 40, letterSpacing: '-0.03em' }}><div style={{ width: 20, height: 20, background: '#C9A227', transform: 'rotate(45deg)' }} />Dealflo</div>
      <div style={{ display: 'flex', fontSize: title.length > 60 ? 64 : 78, lineHeight: 1.06, letterSpacing: '-0.04em', maxWidth: 1000 }}>{title}</div>
      <div style={{ display: 'flex', fontSize: 28, color: '#B9C2D0' }}>{label}</div>
    </div>,
    { ...ogSize, fonts: [{ name: 'Instrument Sans', data: font, weight: 500 }] },
  );
}
