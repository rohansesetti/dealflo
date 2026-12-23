import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { claimBy, notifyBy, rndEstimate } from '@/lib/rnd';
import { daysTo, fmtDay, gbp } from '@/lib/format';
import { Back, Card, Chip, Flash, Hidden, PageHeader } from '@/components/ui';
import { saveRnd, setRndStatus } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Rnd({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['founder']);
  const sp = await searchParams;
  const c = await db().get('rnd', `rnd_${me.id}`);
  const partner = c?.partnerId ? await db().get('users', c.partnerId) : null;
  const e = c ? rndEstimate(c.spend, c.total, c.lossMaking) : null;
  const notify = c?.firstClaim ? notifyBy(c.periodEnd) : '', claim = c ? claimBy(c.periodEnd) : '';
  return (
    <>
      <PageHeader icon="bulb" title="R&D and grants" sub="See roughly what an R&D claim could be worth, keep track of the deadlines, and get help from a specialist firm. Grants that need match funding can be raised here too." />
      <Flash sp={sp} />
      {c && e && (
        <dl className="terms">
          <div><dt>Likely scheme</dt><dd>{c.scheme}<small>{Math.round(e.intensity * 100)}% of spend is R&amp;D</small></dd></div>
          <div><dt>Rough value</dt><dd>{gbp(c.estimate)}<small>about {Math.round(e.rate * 1000) / 10}% of qualifying spend</small></dd></div>
          <div><dt>{c.firstClaim ? 'Tell HMRC by' : 'Claim by'}</dt><dd>{fmtDay(c.firstClaim ? notify : claim)}<small>{(daysTo(c.firstClaim ? notify : claim) ?? 0) >= 0 ? `${daysTo(c.firstClaim ? notify : claim)} days` : 'passed'}</small></dd></div>
          <div><dt>Help</dt><dd>{partner ? partner.org || partner.name : c.wantsHelp ? 'Asked' : 'None'}<small>{c.status}</small></dd></div>
        </dl>
      )}
      {c?.grant?.matchNeeded ? (
        <div className="next" style={{ display: 'flex' }}>◆ Your grant needs {gbp(c.grant.matchNeeded)} of match funding. <Link href="/my-deals" style={{ marginLeft: 6 }}>Raise it on Dealflo</Link></div>
      ) : null}
      <div className="split">
        <Card title={c ? 'Update your details' : 'Your company'}>
          <form action={saveRnd} className="form"><Back to="/rnd" />
            <label className="f">Company<input name="company" required maxLength={120} defaultValue={c?.company ?? me.org} /></label>
            <label className="f">Accounting period ends<input name="periodEnd" type="date" required defaultValue={c?.periodEnd} /></label>
            <label className="f">Qualifying R&amp;D spend (£)<input name="spend" type="number" min={0} required defaultValue={c?.spend} /><span className="note" style={{ fontWeight: 400 }}>Staff, subcontractors, software, data and cloud, consumables on R&amp;D.</span></label>
            <label className="f">Total spend in the period (£)<input name="total" type="number" min={0} required defaultValue={c?.total} /></label>
            <label className="f">This period, the company is<select name="lossMaking" defaultValue={c?.lossMaking === false ? 'no' : 'yes'}><option value="yes">Loss-making</option><option value="no">Profitable</option></select></label>
            <label className="f">Claimed R&amp;D relief in the last 3 years?<select name="firstClaim" defaultValue={c?.firstClaim === false ? 'no' : 'yes'}><option value="yes">No, this would be the first</option><option value="no">Yes</option></select></label>
            <label className="f">Grant (if any)<input name="grantName" maxLength={120} placeholder="e.g. Innovate UK competition" defaultValue={c?.grant?.name} /></label>
            <label className="f">Grant amount (£)<input name="grantAmount" type="number" min={0} defaultValue={c?.grant?.amount} /></label>
            <label className="f">Match funding you need to find (£)<input name="matchNeeded" type="number" min={0} defaultValue={c?.grant?.matchNeeded} /></label>
            <label className="check full"><input type="checkbox" name="wantsHelp" defaultChecked={c?.wantsHelp} /><span>I&apos;d like a specialist R&amp;D and grants firm to help.</span></label>
            <label className="check full"><input type="checkbox" name="share" defaultChecked={c?.share} /><span>Share these details with Dealflo&apos;s partner firms so one can contact me.</span></label>
            <div className="full"><button className="btn">Save and estimate</button></div>
          </form>
        </Card>
        <div className="col" style={{ gap: 24 }}>
          <Card title="How it works">
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
              <li><b>Merged scheme:</b> a 20% credit on qualifying spend, worth about 15% after tax for a profitable company and about 16% for a loss-making one.</li>
              <li><b>Enhanced support (ERIS):</b> loss-making companies whose R&amp;D is at least 30% of total spend can get about 27% back in cash.</li>
              <li>If you haven&apos;t claimed in the last three years, you must tell HMRC within six months of the period end, or you can&apos;t claim for it.</li>
              <li>Claims can be capped by your PAYE bill, and HMRC checks claims closely. Use a reputable firm.</li>
            </ul>
            <p className="note" style={{ margin: 0 }}>A rough guide for periods starting on or after 1 April 2024, not tax advice.</p>
          </Card>
          {c?.partnerId && (
            <Card title="Your R&D firm">
              <p style={{ margin: 0 }}><b>{partner?.org || partner?.name}</b> is helping with your claim. Message them from Messages.</p>
              <form action={setRndStatus}><Back to="/rnd" /><Hidden name="id" value={c.id} /><Hidden name="release" value="1" /><button className="btn xs o">Stop working with this firm</button></form>
            </Card>
          )}
          {c && !c.partnerId && c.wantsHelp && <Card><span><Chip tone={c.share ? 'gold' : ''}>{c.share ? 'Shared with partner firms' : 'Not shared'}</Chip> {c.share ? 'A partner firm will be in touch.' : 'Tick “Share these details” so a firm can contact you.'}</span></Card>}
        </div>
      </div>
    </>
  );
}
