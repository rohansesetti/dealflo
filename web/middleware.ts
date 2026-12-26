import { NextResponse, type NextRequest } from 'next/server';

// Quick gate: member pages need a session cookie, otherwise go to log in.
// The real check (valid session, right role) happens on every page and action via requireUser().
export function middleware(req: NextRequest) {
  if (!req.cookies.get('dealflo_session')?.value) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// Everything except the homepage, log in, sign up, password reset, the legal pages, the SEIS and EIS page, How it works, the Learn pages and guides, link preview images, the /for/ audience pages, APIs (which check for themselves) and static files.
export const config = { matcher: ['/((?!login|signup|forgot|reset|privacy|terms|cookies|complaints|tax-relief|seis|guides|learn|how-it-works|opengraph-image|apple-icon|for/|p/|risk|api/|_next/)(?![^/]*\\.[a-z0-9]+$).+)'] };
