import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentUser, needsTwoStep } from '@/lib/auth';
import { db } from '@/lib/db';
import { open } from '@/lib/integrations/secret';
import { otpauth } from '@/lib/totp';
import { Flash } from '@/components/ui';
import { confirmTwoStep, newRecoveryCodes, savedCodes, startTwoStep, turnOffTwoStep, logout } from '../actions';

export const metadata = { title: 'Two-step login · Dealflo', robots: { index: false } };

export default async function TwoStep({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const pub = await currentUser();
  if (!pub) redirect('/login');
  const u = (await db().get('users', pub.id))!;
  const required = needsTwoStep(pub) || (u.role === 'irm');
  const t = u.totp;
  const codes = t?.show ? open(t.show).split(' ') : null;
  const secret = t && !t.enabledAt ? open(t.secret) : '';
  return (
    <div className="card">
      <h1>Two-step login</h1>
      <Flash sp={sp} />
      {codes ? <>
        <p style={{ margin: 0 }}>Two-step login is on. Save these recovery codes somewhere safe, like a password manager. Each one works once if you lose your phone. You won’t see them again.</p>
        <ol className="codes" aria-label="Recovery codes">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ol>
        <form action={savedCodes}><button className="btn g">I’ve saved them</button></form>
      </> : t?.enabledAt ? <>
        <p style={{ margin: 0 }}>Two-step login is on. When you log in we ask for a code from your authenticator app. You have {t.recovery.length} recovery code{t.recovery.length === 1 ? '' : 's'} left.</p>
        <form action={newRecoveryCodes} className="form" style={{ gridTemplateColumns: '1fr' }}>
          <label className="f">Make new recovery codes (the old ones stop working)<input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="Code from your app" required maxLength={8} /></label>
          <button className="btn o">Make new codes</button>
        </form>
        {u.role !== 'irm' && <form action={turnOffTwoStep} className="form" style={{ gridTemplateColumns: '1fr' }}>
          <label className="f">Turn two-step login off<input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="Code from your app" required maxLength={8} /></label>
          <button className="btn o">Turn off</button>
        </form>}
        <p className="note"><Link href="/dashboard">Back to Dealflo</Link></p>
      </> : t ? <>
        <ol className="steps">
          <li>Open an authenticator app on your phone: Google Authenticator, Microsoft Authenticator, 1Password or similar.</li>
          <li>Add an account and choose to enter a setup key. Use the name Dealflo and this key:<code className="key">{secret.match(/.{1,4}/g)!.join(' ')}</code>On your phone you can <a href={otpauth(u.email, secret)}>tap here to add it</a> instead.</li>
          <li>Type the 6-digit code the app shows.</li>
        </ol>
        <form action={confirmTwoStep} className="form" style={{ gridTemplateColumns: '1fr' }}>
          <label className="f">Code<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={8} style={{ fontSize: 22, letterSpacing: '.2em' }} /></label>
          <button className="btn g">Turn on two-step login</button>
        </form>
      </> : <>
        <p style={{ margin: 0 }}>{required ? 'Team accounts can see every investor, so they need a second step when logging in: a 6-digit code from an app on your phone. It takes two minutes to set up.' : 'Add a second step when you log in: a 6-digit code from an app on your phone. Someone who learns your password still can’t get in.'}</p>
        <form action={startTwoStep}><button className="btn g">Set up two-step login</button></form>
        {!required && <p className="note"><Link href="/profile">Not now</Link></p>}
      </>}
      {required && !t?.enabledAt && <form action={logout}><button className="btn o sm">Log out</button></form>}
    </div>
  );
}
