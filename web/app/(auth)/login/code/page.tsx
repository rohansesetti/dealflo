import Link from 'next/link';
import { Flash } from '@/components/ui';
import { loginCode } from '../../actions';

export const metadata = { title: 'Enter your code · Dealflo', robots: { index: false } };

export default async function Code({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="card">
      <h1>Enter your code</h1>
      <p className="note" style={{ margin: 0 }}>Open your authenticator app and type the 6-digit code for Dealflo.</p>
      <Flash sp={sp} />
      <form action={loginCode} className="form" style={{ gridTemplateColumns: '1fr' }}>
        <label className="f">Code<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} autoFocus style={{ fontSize: 22, letterSpacing: '.2em' }} /></label>
        <button className="btn g">Log in</button>
      </form>
      <p className="note">Lost your phone? Type one of your recovery codes instead, or ask a Dealflo admin to reset two-step login. <Link href="/login">Start again</Link></p>
    </div>
  );
}
