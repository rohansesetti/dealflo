import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { PARTNER_TYPES, type PartnerType } from '@/lib/db/types';
import { joinLink, partnerBook, partnerLink } from '@/lib/partners';
import { fmtDay, gbp } from '@/lib/format';
import { Back, Card, Chip, Flash, PageHeader, Stats } from '@/components/ui';
import { savePartnerFirm } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const NEXT: Record<PartnerType, [string, string, string][]> = {
  Accountant: [['Plan a client’s relief', 'SEIS and EIS relief across this year and last, with carry back and gains, plus a summary to send them.', '/partner/calculator'], ['Run the Gains finder', 'See which clients can still defer a gain into EIS or use SEIS reinvestment relief.', '/partner/gains'], ['Send the tax-year campaign', 'An email and webinar outline for clients before 5 April.', '/partner/kit'], ['Check clients’ certificates', 'See who is waiting on SEIS3 or EIS3 forms.', '/partner/clients']],
  'R&D and grants': [['Pick up open R&D cases', 'Founders on Dealflo who asked for help with a claim or a grant.', '/partner/rnd'], ['Refer grant winners', 'Clients who need match funding can raise it here.', '/partner/kit']],
  'Financial planner': [['Plan a client’s relief', 'What SEIS and EIS would do for a client’s tax this year and last, with a summary to send them.', '/partner/calculator'], ['Run the Gains finder', 'Clients with recent gains who could defer them into EIS.', '/partner/gains'], ['Send the tax-year campaign', 'An email for clients who have used their other allowances.', '/partner/kit']],
  'Wealth manager': [['Plan a client’s relief', 'What SEIS and EIS would do for a client’s tax this year and last, with a summary to send them.', '/partner/calculator'], ['Run the Gains finder', 'Clients with recent gains who could defer them into EIS.', '/partner/gains'], ['Send the tax-year campaign', 'An email for clients looking at SEIS and EIS.', '/partner/kit']],
  'Law firm': [['Refer founders preparing to raise', 'Share your page with clients who are getting ready.', '/partner/kit']],
  Other: [['Share your page', 'Send clients your Dealflo page.', '/partner/kit']],
};

export default async function PartnerHome({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['partner']);
  const sp = await searchParams;
  const type = me.partnerType ?? 'Other';
  const b = await partnerBook(me.id);
  const due = b.fees.filter((f) => f.status === 'Due').reduce((a, f) => a + f.amount, 0), paid = b.fees.filter((f) => f.status === 'Paid').reduce((a, f) => a + f.amount, 0);
  return (
    <>
      <PageHeader icon="grid" title={me.org || me.name} sub={`Partner firm: ${type}. Everything here is set up for how your firm works.`}><Chip tone="gold">{type}</Chip></PageHeader>
      <Flash sp={sp} />
      <Stats items={[['Investors joined', String(b.investors.length)], ['Founders joined', String(b.founders.length)], ['Sharing with you', String(b.sharing.length)], ['Fees due to you', gbp(due), due ? 'gold' : ''], ['Fees paid', gbp(paid)]]} />
      <div className="split">
        <Card title="What to do next">
          <ul className="tdl">{NEXT[type].map(([t, d, h]) => <li key={t}><span className="tdd" aria-hidden="true" style={{ background: 'var(--gold)' }} /><span className="grow"><b>{t}</b><span className="note">{d}</span></span><Link className="btn xs" href={h}>Open</Link></li>)}</ul>
        </Card>
        <Card title="Your Dealflo page">
          <p className="note" style={{ margin: 0 }}>Send clients here. Anyone who joins from it is linked to your firm, and chooses whether you can see their investments.</p>
          <div className="kv">
            <div><span>Your page</span><b><a href={partnerLink(me)}>{partnerLink(me).replace(/^https?:\/\//, '')}</a></b></div>
            <div><span>Investor sign-up</span><b style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{joinLink(me, 'investor')}</b></div>
            <div><span>Founder sign-up</span><b style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{joinLink(me, 'founder')}</b></div>
          </div>
        </Card>
      </div>
      <Card title="Fees" aside={<span className="note">Recorded by the Dealflo team under your partner agreement</span>}>
        {b.fees.length ? <ul className="tdl">{b.fees.map((f) => <li key={f.id}><span className="grow"><b>{f.text}</b><span className="note">{fmtDay(f.createdAt)}{f.paidAt ? `, paid ${fmtDay(f.paidAt)}` : ''}</span></span><b>{gbp(f.amount)}</b><Chip tone={f.status === 'Paid' ? 'ok' : 'gold'}>{f.status}</Chip></li>)}</ul> : <p className="note" style={{ margin: 0 }}>No fees yet. They appear here when a client you referred buys a package or a round closes.</p>}
      </Card>
      <Card title="Firm details">
        <form action={savePartnerFirm} className="form"><Back to="/partner" />
          <label className="f">Firm name<input name="org" defaultValue={me.org} required maxLength={160} /></label>
          <label className="f">Industry (sets your tools)<select name="partnerType" defaultValue={type}>{PARTNER_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <div className="full"><button className="btn sm">Save</button></div>
        </form>
      </Card>
    </>
  );
}
