// Homepage product views, built from the same parts as the platform (key numbers, revenue chart, round meter).
// The company is a sample and is labelled as one: real deal figures on a public page are a financial promotion.
import type { ReactNode } from 'react';
import { KeyNumbers, RevenueColumns } from './Infographics';

export const SAMPLE = {
  company: 'Tidewell Energy', tagline: 'Heat batteries that let small factories run on off-peak power',
  brief: 'Tidewell stores cheap overnight electricity as heat and releases it through the working day. The company says its eight paid pilots cut energy bills by about a third.',
  metrics: [{ label: 'Contracted revenue', value: '£410k' }, { label: 'Paid pilots', value: '8' }, { label: 'Cut in energy bills', value: '31%' }, { label: 'Gross margin', value: '42%' }],
  revenue: [{ period: '2024', amount: 38000 }, { period: '2025', amount: 162000 }, { period: '2026', amount: 410000 }, { period: '2027F', amount: 1300000 }],
};

export function Browser({ url, children, className = '' }: { url: string; children: ReactNode; className?: string }) {
  return (
    <div className={`H-win ${className}`}>
      <div className="H-winbar" aria-hidden="true"><i /><i /><i /><span>{url}</span></div>
      <div className="H-winbody">{children}</div>
    </div>
  );
}

export function DealHead({ chip, assured }: { chip: string; assured?: boolean }) {
  return (
    <div className="H-ah">
      <span className="H-logo">TE</span>
      <div><b>{SAMPLE.company}</b><small>{SAMPLE.tagline}</small></div>
      <span className="H-chips">{assured && <span className="H-chip ok">Advance assurance seen</span>}<span className="H-chip">{chip}</span></span>
    </div>
  );
}
export const Round = ({ big }: { big?: boolean }) => (
  <div className={`H-round${big ? ' big' : ''}`}>
    <div className="H-rtop"><b>£390,000</b><span>of £600,000</span></div>
    <div className="H-meter"><i style={{ width: '58%' }} /><i className="s" style={{ width: '7%' }} /><b style={{ left: '50%' }} /></div>
    <div className="H-scale"><span>Committed and soft-circled</span><span>Minimum close reached</span></div>
  </div>
);

/** Raising: what we read out of a founder's deck, ready for them to approve. */
export function RaiseView() {
  const found: [string, string][] = [['The deal in 60 seconds', 'Written for you to edit'], ['Key numbers', '4 found'], ['Revenue', '2024 to 2027, forecast marked'], ['Use of funds', 'Adds to 100%']];
  return (
    <div className="H-card">
      <div className="H-file"><i aria-hidden="true" /><b>Seed deck.pdf</b><span>Read</span></div>
      <ul className="H-found">{found.map(([a, b]) => <li key={a}><span className="H-tick" aria-hidden="true" /><b>{a}</b><small>{b}</small></li>)}</ul>
      <span className="H-fakebtn">Publish to my investor page</span>
    </div>
  );
}

/** Introducing: a partner's introductions and what each paid. */
export function EarnView() {
  const rows: [string, string, string, string][] = [['Founder, climate', '18 October', 'Closed', '£2,500'], ['Investor, angel', '9 November', 'Invested', '£300'], ['Founder, fintech', '3 November', 'Raising', ''], ['Founder, health', '2 December', 'In review', '']];
  return (
    <div className="H-card">
      <div className="H-paid"><span>Paid to you this year</span><b>£2,800</b></div>
      <ul className="H-intros">{rows.map(([a, b, c, d]) => <li key={a}><span>{a}<small>{b}</small></span><span className={`H-tag${d ? ' g' : ''}`}>{c}</span><b>{d}</b></li>)}</ul>
    </div>
  );
}

/** The full investor page of the sample company. */
export function DealView() {
  return (
    <Browser url="dealflo.uk/deals/tidewell-energy" className="H-anatwin">
      <DealHead chip="Seed" assured />
      <div className="H-agrid">
        <div className="H-acol">
          <div className="H-brief"><span>The deal in 60 seconds</span><p>{SAMPLE.brief}</p></div>
          <div className="H-app"><KeyNumbers metrics={SAMPLE.metrics.slice(0, 3)} /></div>
          <div className="H-app H-revwrap"><RevenueColumns series={SAMPLE.revenue.filter((x) => !x.period.endsWith('F'))} label="Revenue" /></div>
          <div className="H-hlrisk">
            <div><span className="up">Why investors are looking</span><p>8 paid pilots · Innovate UK grant</p></div>
            <div className="r"><span className="risk">Risks to weigh up</span><p>Hardware costs more to scale · Depends on energy price spreads</p></div>
          </div>
          <figure className="H-signoff"><i aria-hidden="true">AN</i><div><figcaption><b>Reviewed by a named analyst</b> <span>Their name and role go here</span></figcaption><blockquote>Eight paid pilots and Innovate UK backing. The main risks are the cost of scaling the hardware and energy price spreads.</blockquote></div></figure>
        </div>
        <div className="H-acol side">
          <div><Round big /></div>
          <div className="H-room"><span>Deal room</span><ul><li>Pitch deck</li><li>Financial model</li><li>Accounts</li><li>Our review memo</li></ul><small>Opens when you sign the NDA</small></div>
        </div>
      </div>
    </Browser>
  );
}

/** The analyst's sign-off, floating beside the phone in the homepage hero. */
export function SignOffCard() {
  return (
    <div className="H-glass">
      <div className="H-gtop"><i aria-hidden="true">AN</i><span><b>Analyst sign-off</b><small>Tidewell Energy, sample</small></span><span className="H-tick" aria-hidden="true" /></div>
      <ul><li><span>Figures checked</span><b>4 of 4</b></li><li><span>Risks written down</span><b>2</b></li><li><span>Advance assurance</span><b>Seen</b></li></ul>
    </div>
  );
}

/** One deal on a phone. tax adds the SEIS panel, for the SEIS page. Both phones run off the bottom of the hero on purpose. */
export function PhoneView({ tax }: { tax?: boolean }) {
  return (
    <div className="H-phone">
      <div className="H-pstat" aria-hidden="true"><b>9:41</b><span><i /><i /><i /></span></div>
      <div className="H-pbar" aria-hidden="true"><span>‹ Deals</span><span className="H-chip">{tax ? 'SEIS' : 'Seed'}</span></div>
      <div className="H-pbody">
        <div className="H-ph"><span className="H-logo">TE</span><div><b>{SAMPLE.company}</b><small>Seed round, through one SPV</small></div></div>
        <Round />
        {tax && <div className="H-prelief">
          <span>If you put in £10,000</span>
          <div className="H-fl"><span>Income tax back</span><b>£5,000</b></div>
          <div className="H-fl"><span>Costs you</span><b>£5,000</b></div>
          <div className="H-fl"><span>Most you could lose</span><b>£2,750</b></div>
        </div>}
        <div className="H-brief"><span>The deal in 60 seconds</span><p>{SAMPLE.brief}</p></div>
        <div className="H-app"><KeyNumbers metrics={SAMPLE.metrics} /></div>
        <p className="H-src">From the company’s pitch deck. <em>Checked by Dealflo</em></p>
      </div>
    </div>
  );
}
