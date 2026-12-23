import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { countView } from '@/lib/stats';
import { clientIp, rateLimited, sameOrigin } from '@/lib/security';

// Cookieless page counting: the page and where the visit came from. Nothing that identifies a person is kept.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 204 });
  if (rateLimited(clientIp(await headers()), 'track', 120, 60_000)) return new NextResponse(null, { status: 204 });
  let b: { p?: unknown; r?: unknown; s?: unknown } = {};
  try { b = JSON.parse((await req.text()).slice(0, 2000)); } catch { return new NextResponse(null, { status: 204 }); }
  const path = typeof b.p === 'string' && b.p.startsWith('/') && !b.p.startsWith('/api') ? b.p : '';
  if (!path) return new NextResponse(null, { status: 204 });
  // A campaign tag wins; otherwise the referring site's name; our own pages count as Direct.
  const own = new URL(req.url).host;
  let source = typeof b.s === 'string' && /^[\w .-]{1,40}$/.test(b.s) ? b.s.toLowerCase() : '';
  if (!source && typeof b.r === 'string') { try { const h = new URL(b.r).hostname.replace(/^www\./, ''); if (h && h !== own.split(':')[0]) source = h; } catch { /* not a URL */ } }
  await countView(path, source || 'Direct');
  return new NextResponse(null, { status: 204 });
}
