import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { currentUser } from '@/lib/auth';
import { connect, sync, type Provider } from '@/lib/integrations/ledger';
import { siteUrl } from '@/lib/integrations/secret';

const back = (key: 'ok' | 'error', msg: string) => NextResponse.redirect(`${siteUrl()}/connections?${key}=${encodeURIComponent(msg)}`);

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const me = await currentUser();
  if (!me) return NextResponse.redirect(`${siteUrl()}/login`);
  const url = new URL(req.url), jar = await cookies(), saved = jar.get('ledger_state')?.value ?? '';
  jar.set('ledger_state', '', { path: '/api/ledger', maxAge: 0 });
  if (url.searchParams.get('error')) return back('error', 'The connection was cancelled.');
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  if (!code || !state || saved !== `${provider}.${state}` || (provider !== 'xero' && provider !== 'quickbooks')) return back('error', 'That connection link expired. Try again.');
  try {
    await connect(provider as Provider, me.id, code, url.searchParams.get('realmId') ?? undefined);
    const n = await sync(me.id).catch(() => 0);
    return back('ok', n ? `Connected. ${n} months of figures are in your Financials.` : 'Connected. Press Sync now to pull your figures.');
  } catch (e) {
    return back('error', e instanceof Error ? e.message : 'Could not connect.');
  }
}
