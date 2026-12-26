import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { INVESTOR_CATEGORIES, ROLE_LABEL, SECTORS, STAGES } from '@/lib/db/types';
import { fmtDay } from '@/lib/format';
import { Back, Card, Flash, PageHeader } from '@/components/ui';
import { certifyInvestor, saveEmailChoices, saveProfile, setPartnerShare } from '../actions';
import { statusCurrent, statusEnds } from '@/lib/onboarding';
import { createRequest } from '../support/actions';
import { changePassword } from '../../(auth)/actions';
import { db } from '@/lib/db';
import type { PublicUser } from '@/lib/db/types';

type SP = Promise<Record<string, string | string[] | undefined>>;
const STATEMENTS: Record<string, string> = {
  'High net worth': 'In the last financial year I had an annual income of £100,000 or more, or net assets of £250,000 or more (not counting my home or pension).',
  Sophisticated: 'I have the knowledge and experience to understand the risks of investing in unlisted companies, for example as a business angel or a director of a company with turnover of at least £1 million.',
  Restricted: 'In the next 12 months I will not invest more than 10% of my net assets in unlisted shares and similar investments.',
};
export default async function Profile({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const firm = me.partnerId ? await db().get('users', me.partnerId) : null;
  return (
    <>
      <PageHeader icon="user" title="Profile" sub={`${ROLE_LABEL[me.role]} · ${me.email}`} />
      <Flash sp={sp} />
      {firm && PartnerShare(me, firm.org || firm.name)}
      {me.role === 'investor' && (
        <Card title="Investor status" id="status">
          {statusCurrent(me) ? <p style={{ margin: 0 }}>You confirmed you are a <b>{me.investorCategory}</b> investor on {fmtDay(me.investorCertifiedAt!)}. We’ll ask you again by {fmtDay(statusEnds(me))}.</p> : (
            <form action={certifyInvestor} className="col"><Back to="/profile" />
              <p className="note" style={{ margin: 0 }}>UK rules only let us show early-stage investments to people in one of these groups. Choose the one that applies to you.</p>
              {INVESTOR_CATEGORIES.map((c, i) => <label key={c} className="check"><input type="radio" name="category" value={c} defaultChecked={i === 0} /><span><b>{c} investor.</b> {STATEMENTS[c]}</span></label>)}
              <label className="check"><input type="checkbox" name="confirm" required /><span>I confirm the statement I chose is true.</span></label>
              <label className="check"><input type="checkbox" name="risk" required /><span>I understand I could lose all the money I invest, and that I may not be able to sell the shares.</span></label>
              <button className="btn g" style={{ alignSelf: 'flex-start' }}>Confirm my status</button></form>)}
        </Card>
      )}
      <Card title="Your details">
        <form action={saveProfile} className="form"><Back to="/profile" />
          <label className="f">Name<input name="name" defaultValue={me.name} required maxLength={120} /></label>
          <label className="f">Company or firm<input name="org" defaultValue={me.org} maxLength={160} /></label>
          <label className="f full">A line about you (shown in the members directory)<textarea name="bio" defaultValue={me.bio ?? ''} maxLength={400} rows={2} /></label>
          {me.role === 'investor' && <>
            <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Sectors you invest in</legend><div className="row">{SECTORS.map((s) => <label key={s} className="check"><input type="checkbox" name="sectors" value={s} defaultChecked={me.sectors?.includes(s)} /><span>{s}</span></label>)}</div></fieldset>
            <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Stages</legend><div className="row">{STAGES.map((s) => <label key={s} className="check"><input type="checkbox" name="stages" value={s} defaultChecked={me.stages?.includes(s)} /><span>{s}</span></label>)}</div></fieldset>
            <label className="f">Tax relief<select name="reliefPref" defaultValue={me.reliefPref ?? 'Any'}><option>Any</option><option>SEIS</option><option>EIS</option></select></label>
            <label className="f">Largest ticket (£)<input name="ticketMax" type="number" min={0} defaultValue={me.ticketMax ?? ''} /></label>
          </>}
          {me.role === 'irm' && <label className="f">Commission rate (%)<input name="commissionPct" type="number" min={0} max={20} step={0.1} defaultValue={me.commissionPct ?? ''} /></label>}
          <button className="btn full" style={{ justifySelf: 'start' }}>Save</button>
        </form>
      </Card>
      <Card title="Sign-in and security">
        <div className="kv">
          <div><span>Email</span><b>{me.email}{me.emailVerifiedAt ? ' (confirmed)' : ' (not confirmed yet)'}</b></div>
          <div><span>Two-step login</span><b>{me.totp?.enabledAt ? 'On' : 'Off'}</b></div>
        </div>
        <div className="row"><Link className="btn sm o" href="/two-step">{me.totp?.enabledAt ? 'Manage two-step login' : 'Turn on two-step login'}</Link></div>
        <details><summary className="btn sm o">Change password</summary>
          <form action={changePassword} className="form" style={{ marginTop: 12 }}>
            <label className="f">Current password<input name="current" type="password" autoComplete="current-password" required /></label>
            <label className="f">New password<input name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
            <label className="f">New password again<input name="again" type="password" autoComplete="new-password" required minLength={10} /></label>
            <button className="btn sm full" style={{ justifySelf: 'start' }}>Change password</button>
          </form></details>
      </Card>
      <Card title="Emails" id="emails">
        <form action={saveEmailChoices} className="col"><Back to="/profile" />
          <label className="check"><input type="checkbox" name="deals" defaultChecked={!me.emailOff?.includes('deals')} /><span>Company updates, answers to my questions and new matches</span></label>
          <label className="check"><input type="checkbox" name="messages" defaultChecked={!me.emailOff?.includes('messages')} /><span>New messages</span></label>
          <p className="note" style={{ margin: 0 }}>We always email you about security, your investments and your requests to the team.</p>
          <button className="btn sm" style={{ alignSelf: 'flex-start' }}>Save</button></form>
      </Card>
      <Card title="Your data">
        <p className="note" style={{ margin: 0 }}>Download a copy of what we hold about you, or ask us to close your account. UK rules mean we may have to keep some records, such as identity checks and investments, after it’s closed.</p>
        <div className="row"><a className="btn sm o" href="/api/my-data" download>Download my data</a>
          {me.role !== 'irm' && <details><summary className="btn sm o">Close my account</summary>
            <form action={createRequest} className="col" style={{ marginTop: 12 }}><Back to="/profile" /><input type="hidden" name="topic" value="My account" /><input type="hidden" name="subject" value="Please close my account" />
              <label className="f">Anything we should know?<textarea className="in" name="body" rows={3} maxLength={1000} required defaultValue="Please close my account and delete the data you don’t have to keep." /></label>
              <button className="btn sm" style={{ alignSelf: 'flex-start' }}>Send the request</button></form></details>}
        </div>
      </Card>
    </>
  );
}

function PartnerShare(me: PublicUser, name: string) {
  return (
    <Card title="Your adviser" id="adviser">
      <p className="note" style={{ margin: 0 }}>You joined through {name}. {me.sharePartner ? `${name} can see your Dealflo investments, certificates and tax pack.` : `${name} can't see your Dealflo activity.`}</p>
      <form action={setPartnerShare}><Back to="/profile" />{!me.sharePartner && <input type="hidden" name="share" value="on" />}<button className="btn sm o">{me.sharePartner ? `Stop sharing with ${name}` : `Share with ${name}`}</button></form>
    </Card>
  );
}
