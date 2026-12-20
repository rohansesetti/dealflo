import { NextResponse, type NextRequest } from 'next/server';

// Team-only pages (/team and /api/team) sit behind a login set with TEAM_USER and TEAM_PASSWORD.
// This is a stopgap: replace it with your auth provider (accounts, 2FA) when the rest of the app moves over.
export function middleware(req: NextRequest) {
  const user = process.env.TEAM_USER;
  const pass = process.env.TEAM_PASSWORD;
  if (!user || !pass || pass.length < 12) {
    return new NextResponse('Team area is locked: set TEAM_USER and a TEAM_PASSWORD of 12+ characters.', { status: 503 });
  }
  const header = req.headers.get('authorization') ?? '';
  const [scheme, encoded] = header.split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = atob(encoded);
    const i = decoded.indexOf(':');
    if (i > 0 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), pass)) return NextResponse.next();
  }
  return new NextResponse('Login required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Dealflo team", charset="UTF-8"' } });
}

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const config = { matcher: ['/team/:path*', '/api/team/:path*'] };
