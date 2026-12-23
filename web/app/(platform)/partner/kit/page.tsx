import { requireUser } from '@/lib/auth';
import type { PartnerType } from '@/lib/db/types';
import { joinLink, partnerLink } from '@/lib/partners';
import { Card, PageHeader } from '@/components/ui';

const EMAIL: Record<PartnerType, (firm: string, link: string) => { subject: string; body: string }> = {
  Accountant: (firm, link) => ({ subject: 'Before 5 April: SEIS and EIS, if they suit you', body: `Hello [name],\n\nIf you have a large income tax bill this year, or you sold shares or property recently, SEIS and EIS may be worth a look before 5 April.\n\nSEIS gives 50% income tax relief and EIS 30%, and both can be carried back a year. EIS can also defer a capital gain. They are high-risk investments in early-stage companies, so they only suit people who can afford to lose the money and wait several years.\n\n${firm} has partnered with Dealflo, where companies are reviewed before investors see them and every investor goes through identity and risk checks. If you join through our page, you can let us see your investments and certificates, which makes your return simpler:\n${link}\n\nIf you’d like to talk it through, reply to this email.\n\n[Your name]\n${firm}` }),
  'R&D and grants': (firm, link) => ({ subject: 'Funding the rest of your project', body: `Hello [name],\n\nMany grants ask you to fund part of the project yourself, and an R&D credit only arrives after the year ends. If you’re thinking about raising to cover the gap, ${firm} has partnered with Dealflo.\n\nDealflo reviews your company for investors, writes it up the way they read, and runs the round to one clean close:\n${link}\n\nHappy to talk it through.\n\n[Your name]\n${firm}` }),
  'Financial planner': (firm, link) => ({ subject: 'SEIS and EIS: is it worth considering?', body: `Hello [name],\n\nFor clients who have used their pension and ISA allowances, SEIS and EIS are sometimes the next step. They give income tax relief of 50% and 30%, but they are high-risk, illiquid investments and only suit a small part of a portfolio.\n\nWe have partnered with Dealflo, which reviews companies before investors see them and checks every investor before they can invest. You can find out more here:\n${link}\n\nLet’s discuss whether it fits your plan before you do anything.\n\n[Your name]\n${firm}` }),
  'Wealth manager': (firm, link) => ({ subject: 'Early-stage investments alongside your portfolio', body: `Hello [name],\n\nSome clients ask about backing early-stage companies and the SEIS and EIS reliefs that come with them. ${firm} has partnered with Dealflo to offer reviewed UK start-ups, with proper checks on every investor.\n\nThese are high-risk, illiquid investments, so they only suit money you can leave for years and could afford to lose. Find out more:\n${link}\n\n[Your name]\n${firm}` }),
  'Law firm': (firm, link) => ({ subject: 'Ready to raise?', body: `Hello [name],\n\nOnce your legal house is in order, the next step is investors. ${firm} has partnered with Dealflo, which reviews your company, writes it up for investors and runs your round to one close:\n${link}\n\n[Your name]\n${firm}` }),
  Other: (firm, link) => ({ subject: 'Dealflo', body: `Hello [name],\n\n${firm} has partnered with Dealflo, where founders raise and investors back reviewed UK start-ups:\n${link}\n\n[Your name]\n${firm}` }),
};
const WEBINAR: Record<'tax' | 'founder', string[]> = {
  tax: ['How SEIS and EIS relief works, including carry-back and loss relief (10 minutes)', 'Who it suits, and who it doesn’t: the risks in plain words (10 minutes)', 'How Dealflo reviews companies and checks investors (10 minutes, Dealflo joins)', 'Questions (15 minutes)'],
  founder: ['What investors look for: the eight Investor Ready™ areas (10 minutes)', 'Grants, R&D credits and equity: using them together (10 minutes)', 'How a round runs on Dealflo, from memo to close (10 minutes, Dealflo joins)', 'Questions (15 minutes)'],
};

export default async function Kit() {
  const me = await requireUser(['partner']);
  const type = me.partnerType ?? 'Other', firm = me.org || me.name;
  const founderSide = type === 'R&D and grants' || type === 'Law firm';
  const e = EMAIL[type](firm, founderSide ? joinLink(me, 'founder') : partnerLink(me));
  return (
    <>
      <PageHeader icon="send" title={founderSide ? 'Campaign kit' : 'Tax-year campaign'} sub={founderSide ? 'Everything you need to introduce founders to Dealflo.' : 'Everything you need to talk to clients about SEIS and EIS before 5 April.'} />
      <Card title="Client email" aside={<span className="note">Copy, edit and send from your own email</span>}>
        <label className="f">Subject<input readOnly value={e.subject} /></label>
        <label className="f">Email<textarea readOnly rows={16} value={e.body} /></label>
      </Card>
      <div className="split">
        <Card title="Client webinar, 45 minutes">
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.8 }}>{WEBINAR[founderSide ? 'founder' : 'tax'].map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="note" style={{ margin: 0 }}>Book a date with the Dealflo team through Messages and we&apos;ll present the middle section.</p>
        </Card>
        <Card title="Keep it compliant">
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
            <li>Talk about Dealflo and the reliefs in general. Don&apos;t promote a particular company or deal; investors see deals only inside Dealflo, after their checks.</li>
            <li>Always say these are high-risk investments: investors can lose everything and may not be able to sell.</li>
            <li>Tell clients if your firm is paid for introductions, as your professional rules require.</li>
            <li>Don&apos;t offer clients rewards for signing up or investing.</li>
            {!founderSide && <li>If you give advice, the normal suitability rules for your firm apply.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}
