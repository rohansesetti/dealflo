import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { Flash } from '@/components/ui';
import { signup } from '../actions';

export const metadata = { title: 'Create an account · Dealflo' };
const ROLES: [string, string][] = [['investor', "I'm investing"], ['founder', "I'm raising"], ['dealmaker', 'I make introductions'], ['student', "I'm learning"], ['advisor', "I'm an advisor"]];

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await currentUser()) redirect('/dashboard');
  const sp = await searchParams;
  return (
    <div className="card">
      <h1>Create your account</h1>
      <Flash sp={sp} />
      <form action={signup} className="form" style={{ gridTemplateColumns: '1fr' }}>
        {typeof sp.ref === 'string' && /^r[a-z0-9]{4,12}$/.test(sp.ref) && <input type="hidden" name="ref" value={sp.ref} />}
        <fieldset className="roles"><legend className="k" style={{ marginBottom: 8 }}>I am</legend>
          {ROLES.map(([v, l], i) => <label key={v}><input type="radio" name="role" value={v} defaultChecked={i === 0} /><span>{l}</span></label>)}
        </fieldset>
        <label className="f">Your name<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label className="f">Work email<input name="email" type="email" autoComplete="email" required /></label>
        <label className="f">Company or firm (optional)<input name="org" maxLength={160} /></label>
        <label className="f">Password<input name="password" type="password" autoComplete="new-password" required minLength={10} /><span className="note" style={{ fontWeight: 400 }}>At least 10 characters.</span></label>
        <label className="check"><input type="checkbox" name="terms" required /><span>I agree to the terms and privacy policy.</span></label>
        <button className="btn g">Create account</button>
      </form>
      <p className="note">Already a member? <Link href="/login">Log in</Link></p>
    </div>
  );
}
