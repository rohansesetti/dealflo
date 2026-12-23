import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { Flash } from '@/components/ui';
import { login } from '../actions';

export const metadata = { title: 'Log in · Dealflo' };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await currentUser()) redirect('/dashboard');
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
      <p className="note">New to Dealflo? <Link href="/signup">Create an account</Link> or <Link href="/#book">book an intro call</Link>.</p>
    </div>
  );
}
