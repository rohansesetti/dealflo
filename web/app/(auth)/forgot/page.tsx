import Link from 'next/link';
import { Flash } from '@/components/ui';
import { forgot } from '../actions';

export const metadata = { title: 'Reset your password · Dealflo' };

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="card">
      <h1>Reset your password</h1>
      <p className="note" style={{ margin: 0 }}>We’ll email you a link to choose a new one. It works once, for an hour.</p>
      <Flash sp={sp} />
      {!sp.ok && <form action={forgot} className="form" style={{ gridTemplateColumns: '1fr' }}>
        <label className="f">Email<input name="email" type="email" autoComplete="email" required /></label>
        <button className="btn g">Email me a link</button>
      </form>}
      <p className="note"><Link href="/login">Back to log in</Link></p>
    </div>
  );
}
