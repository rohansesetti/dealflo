import { homeFor } from '@/lib/nav';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { Flash } from '@/components/ui';
import { login } from '../actions';
import { db } from '@/lib/db';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoMode } from '@/lib/demo';
import { demoLogin, resetDemo } from '../demo';

export const metadata = { title: 'Log in · Dealflo' };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const signedIn = await currentUser();
  if (signedIn) redirect(homeFor(signedIn));
  const sp = await searchParams;
  return (
    <div className="card">
      <h1>Log in to Dealflo</h1>
      <Flash sp={sp} />
      <form action={login} className="form" style={{ gridTemplateColumns: '1fr' }}>
        <label className="f">Email<input name="email" type="email" autoComplete="email" required /></label>
        <label className="f">Password<input name="password" type="password" autoComplete="current-password" required /><Link href="/forgot" className="note" style={{ fontWeight: 500 }}>Forgot your password?</Link></label>
        <button className="btn g">Log in</button>
      </form>
      <p className="note">New to Dealflo? <Link href="/signup">Create an account</Link> or <Link href="/how-it-works#book">book an intro call</Link>.</p>
      {demoMode() && DemoPanel(!!(await db().get('emails', DEMO_ACCOUNTS[0]!.email)))}
    </div>
  );
}

/** Preview only (DEALFLO_DEMO=1, never in production): sign in as any role in one click. */
function DemoPanel(loaded: boolean) {
  return (
    <section className="demo" aria-label="Demo accounts">
      <b>Demo preview</b>
      <span className="note">Everything here is sample data. Log in as anyone below, or with their email and the password <code>{DEMO_PASSWORD}</code>.</span>
      {loaded ? <ul>{DEMO_ACCOUNTS.map((a) => <li key={a.key}><form action={demoLogin}><input type="hidden" name="who" value={a.key} /><button className="demo-acc"><b>{a.name}</b><span>{a.label}</span></button></form></li>)}</ul> : null}
      <form action={resetDemo}><button className="btn o sm">{loaded ? 'Reset the demo data' : 'Load the demo data'}</button></form>
    </section>
  );
}
