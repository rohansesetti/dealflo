import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { db, PARTNER_TYPES } from '@/lib/db';
import { Flash } from '@/components/ui';
import { signup } from '../actions';

export const metadata = { title: 'Create an account · Dealflo' };
const INDUSTRY: Record<string, string> = { Accountant: 'Accountancy and tax', 'R&D and grants': 'R&D tax credits and grants', 'Financial planner': 'Financial planning (IFA)', 'Wealth manager': 'Wealth management', 'Law firm': 'Law firm', Other: 'Something else' };
const ROLES: [string, string][] = [['investor', "I'm investing"], ['founder', "I'm raising"], ['dealmaker', 'I make introductions'], ['student', "I'm learning"], ['advisor', "I'm an advisor"], ['partner', "We're a partner firm"]];

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await currentUser()) redirect('/dashboard');
  const sp = await searchParams;
  const slug = typeof sp.partner === 'string' && /^[a-z0-9-]{3,60}$/.test(sp.partner) ? sp.partner : '';
  const firm = slug ? (await db().list('users', { role: 'partner' })).find((x) => x.partnerSlug === slug) : undefined;
  const pre = typeof sp.role === 'string' && ROLES.some(([v]) => v === sp.role) ? sp.role : 'investor';
  const roles = firm ? ROLES.filter(([v]) => v === 'investor' || v === 'founder') : ROLES;
  return (
    <div className="card">
      <h1>Create your account</h1>
      {firm && <p className="note" style={{ margin: 0 }}>You&apos;re joining through <b>{firm.org || firm.name}</b>.</p>}
      <Flash sp={sp} />
      <form action={signup} className="form" style={{ gridTemplateColumns: '1fr' }}>
        {typeof sp.ref === 'string' && /^r[a-z0-9]{4,12}$/.test(sp.ref) && <input type="hidden" name="ref" value={sp.ref} />}
        {firm && <input type="hidden" name="partner" value={slug} />}
        {typeof sp.utm_source === 'string' && /^[\w .-]{1,40}$/.test(sp.utm_source) && <input type="hidden" name="src" value={sp.utm_source} />}
        <fieldset className="roles"><legend className="k" style={{ marginBottom: 8 }}>I am</legend>
          {roles.map(([v, l]) => <label key={v}><input type="radio" name="role" value={v} defaultChecked={v === pre} /><span>{l}</span></label>)}
        </fieldset>
        {!firm && (
          <div className="ptype">
            <label className="f">Your industry<select name="partnerType" defaultValue={typeof sp.type === 'string' && (PARTNER_TYPES as readonly string[]).includes(sp.type) ? sp.type : ''}>
              <option value="" disabled>Choose your industry</option>{PARTNER_TYPES.map((t) => <option key={t} value={t}>{INDUSTRY[t]}</option>)}</select>
              <span className="note" style={{ fontWeight: 400 }}>Your workspace is set up for it: accountants and planners get the relief planner and gains finder, R&amp;D firms get R&amp;D cases, law firms get founder tools.</span></label>
          </div>
        )}
        <label className="f">Your name<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label className="f">Work email<input name="email" type="email" autoComplete="email" required /></label>
        <label className="f">Company or firm{firm ? ' (optional)' : ''}<input name="org" maxLength={160} /></label>
        <label className="f">Password<input name="password" type="password" autoComplete="new-password" required minLength={10} /><span className="note" style={{ fontWeight: 400 }}>At least 10 characters.</span></label>
        {firm && <label className="check"><input type="checkbox" name="sharePartner" defaultChecked /><span>Let {firm.org || firm.name} see my Dealflo investments and tax certificates. You can change this any time.</span></label>}
        <label className="check"><input type="checkbox" name="terms" required /><span>I agree to the <Link href="/terms" target="_blank">terms of use</Link> and have read the <Link href="/privacy" target="_blank">privacy policy</Link>.</span></label>
        <button className="btn g">Create account</button>
      </form>
      <p className="note">Already a member? <Link href="/login">Log in</Link></p>
    </div>
  );
}
