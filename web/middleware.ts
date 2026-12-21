import { NextResponse, type NextRequest } from 'next/server';

// Quick gate: platform pages need a session cookie, otherwise go to log in.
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

export const config = { matcher: ['/dashboard/:path*', '/deals/:path*', '/portfolio/:path*', '/relief/:path*', '/saved/:path*', '/rooms/:path*', '/my-deals/:path*', '/matching/:path*', '/crm/:path*', '/reports/:path*', '/support/:path*', '/intros/:path*', '/courses/:path*', '/messages/:path*', '/profile/:path*', '/team/:path*', '/requests/:path*', '/outreach/:path*'] };

