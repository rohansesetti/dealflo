import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { currentUser } from '@/lib/auth';
import { authorizeUrl, configured, type Provider } from '@/lib/integrations/ledger';
import { siteUrl } from '@/lib/integrations/secret';

// Starts the OAuth flow for a signed-in founder. A random state in an httpOnly cookie guards the callback.
export async function GET(_req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const me = await currentUser();
  if (!me || !['founder', 'irm'].includes(me.role)) return NextResponse.redirect(`${siteUrl()}/login`);
  if (provider !== 'xero' && provider !== 'quickbooks') return NextResponse.json({ error: 'Unknown provider' }, { status: 404 });
  if (!configured(provider as Provider)) return NextResponse.redirect(`${siteUrl()}/connections?error=${encodeURIComponent('This connection is not set up yet. Ask the team to add the app keys.')}`);
  const state = randomBytes(18).toString('base64url');
  (await cookies()).set('ledger_state', `${provider}.${state}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/ledger', maxAge: 600 });
  return NextResponse.redirect(authorizeUrl(provider as Provider, state));
}
