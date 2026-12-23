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

export function DealHead() {
  return (
    <div className="H-ah">
      <span className="H-logo">TE</span>
      <div><b>{SAMPLE.company}</b><small>{SAMPLE.tagline}</small></div>
      <span className="H-chip">SEIS</span>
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

/** Investing: the investor page of a sample company. */
export function InvestView() {
  return (
    <div className="H-stage">
      <Browser url="dealflo.uk/deals/tidewell-energy">
        <DealHead />
        <div className="H-brief"><span>The deal in 60 seconds</span><p>{SAMPLE.brief}</p></div>
        <div className="H-app"><KeyNumbers metrics={SAMPLE.metrics} /></div>
        <div className="H-app H-revwrap"><RevenueColumns series={SAMPLE.revenue.filter((r) => !r.period.endsWith('F'))} label="Revenue" /></div>
        <p className="H-src">From the company’s pitch deck. <em>Checked by Dealflo</em></p>
      </Browser>
      <div className="H-float" aria-hidden="true">
        <span>SEIS on £10,000</span>
        <b>£5,000</b><small>income tax back</small>
        <div className="H-fl"><span>Costs you</span><b>£5,000</b></div>
        <div className="H-fl"><span>Most you could lose</span><b>£2,750</b></div>
      </div>
    </div>
  );
}

/** Raising: the deck reader turning a pitch deck into the investor page. */
export function RaiseView() {
  const found: [string, string][] = [['The deal in 60 seconds', 'written for you to edit'], ['Key numbers', '4 found'], ['Revenue', '2024 to 2027, forecast marked'], ['Use of funds', '4 parts, adds to 100%'], ['Milestones', '3 done, 2 planned'], ['Team', '3 people']];
  return (
    <div className="H-stage">
      <Browser url="dealflo.uk/my-deals/tidewell-energy">
        <div className="H-deck">
          <div className="H-pdf" aria-hidden="true"><i /><i /><i /><span>Seed deck.pdf</span></div>
          <div className="H-arrow" aria-hidden="true">→</div>
          <ul className="H-found">{found.map(([a, b]) => <li key={a}><span className="H-tick" aria-hidden="true" /><b>{a}</b><small>{b}</small></li>)}</ul>
        </div>
        <div className="H-check"><span className="H-box" aria-hidden="true" />These figures are accurate and match our deck and accounts.</div>
        <span className="H-fakebtn">Publish to my investor page</span>
      </Browser>
      <div className="H-float" aria-hidden="true">
        <span>Your cap table</span>
        <b>1 line</b><small>Dealflo SPV, however many investors back you</small>
        <Round />
      </div>
    </div>
  );
}

/** Introducing: a dealmaker's introductions and what each paid. */
export function EarnView() {
  const rows: [string, string, string, string][] = [['Founder, climate', 'Introduced 18 Oct', 'Round closed', '£2,500'], ['Founder, fintech', 'Introduced 3 Nov', 'Raising', ''], ['Investor, angel', 'Introduced 9 Nov', 'Invested', '£300'], ['Founder, health', 'Introduced 2 Dec', 'In review', '']];
  return (
    <div className="H-stage">
      <Browser url="dealflo.uk/intros">
        <b className="H-wt">Your introductions</b>
        <ul className="H-intros">{rows.map(([a, b, c, d]) => <li key={a}><span>{a}<small>{b}</small></span><span className={`H-tag${d ? ' g' : ''}`}>{c}</span><b>{d || '—'}</b></li>)}</ul>
      </Browser>
      <div className="H-float dark" aria-hidden="true">
        <span>Paid to you this year</span>
        <b>£2,800</b><small>when the rounds you introduced closed</small>
      </div>
    </div>
  );
}

/** The full investor page, for the annotated section. data-k ties each region to its note. */
export function AnatomyView() {
  return (
    <Browser url="dealflo.uk/deals/tidewell-energy" className="H-anatwin">
      <div data-k="head"><DealHead /></div>
      <div className="H-agrid">
        <div className="H-acol">
          <div className="H-brief" data-k="brief"><span>The deal in 60 seconds</span><p>{SAMPLE.brief}</p></div>
          <div className="H-app" data-k="numbers"><KeyNumbers metrics={SAMPLE.metrics.slice(0, 3)} /></div>
          <div className="H-app H-revwrap" data-k="numbers"><RevenueColumns series={SAMPLE.revenue} label="Revenue" /></div>
          <div className="H-hlrisk" data-k="risks">
            <div><span>Why investors are looking</span><p>8 paid pilots · Innovate UK grant</p></div>
            <div className="r"><span>Risks to weigh up</span><p>Hardware costs more to scale · Depends on energy price spreads</p></div>
          </div>
        </div>
        <div className="H-acol side">
          <div data-k="round"><Round big /></div>
          <div className="H-relief" data-k="relief"><span>Tax relief, illustrated</span><div className="H-rbar"><i style={{ width: '50%' }} /><i className="l" style={{ width: '22.5%' }} /><i className="k" style={{ width: '27.5%' }} /></div><small>£10,000 in · £5,000 back · most you could lose £2,750</small></div>
        </div>
      </div>
    </Browser>
  );
}

/** The investor page on a phone: the hero picture. It runs off the bottom of the hero on purpose. */
export function PhoneView() {
  return (
    <div className="H-phone">
      <div className="H-pstat" aria-hidden="true"><b>9:41</b><span><i /><i /><i /></span></div>
      <div className="H-pbar" aria-hidden="true"><span>‹ Deals</span><span className="H-chip">SEIS</span></div>
      <div className="H-pbody">
        <div className="H-ph"><span className="H-logo">TE</span><div><b>{SAMPLE.company}</b><small>Seed round, through one SPV</small></div></div>
        <Round />
        <div className="H-prelief">
          <span>If you put in £10,000</span>
          <div className="H-fl"><span>Income tax back</span><b>£5,000</b></div>
          <div className="H-fl"><span>Costs you</span><b>£5,000</b></div>
          <div className="H-fl"><span>Most you could lose</span><b>£2,750</b></div>
        </div>
        <div className="H-brief"><span>The deal in 60 seconds</span><p>{SAMPLE.brief}</p></div>
        <div className="H-app"><KeyNumbers metrics={SAMPLE.metrics} /></div>
        <p className="H-src">From the company’s pitch deck. <em>Checked by Dealflo</em></p>
      </div>
    </div>
  );
}
