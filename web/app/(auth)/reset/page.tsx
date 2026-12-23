import Link from 'next/link';
import { Flash } from '@/components/ui';
import { find } from '@/lib/onetime';
import { resetPassword } from '../actions';

export const metadata = { title: 'Choose a new password · Dealflo', robots: { index: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const t = typeof sp.t === 'string' ? sp.t : '';
  const live = await find(t, 'reset');
  return (
    <div className="card">
      <h1>Choose a new password</h1>
      <Flash sp={sp} />
      {live ? <form action={resetPassword} className="form" style={{ gridTemplateColumns: '1fr' }}>
        <input type="hidden" name="t" value={t} />
        <label className="f">New password<input name="password" type="password" autoComplete="new-password" required minLength={10} /><span className="note" style={{ fontWeight: 400 }}>At least 10 characters. You’ll be signed out everywhere else.</span></label>
        <label className="f">Type it again<input name="again" type="password" autoComplete="new-password" required minLength={10} /></label>
        <button className="btn g">Save new password</button>
      </form> : <p style={{ margin: 0 }}>This link has expired or was already used. <Link href="/forgot">Ask for a new one</Link>.</p>}
    </div>
  );
}
