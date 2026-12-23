import type { ReactNode } from 'react';
import { BookButton } from './BookButton';
import { Calculators } from './Calculators';

// Public homepage. Every deal, person and figure in the pictures is an illustration and is labelled as one:
// real deal figures on a public page would be a financial promotion and need sign-off first.

const FAQ: [string, string][] = [
  ['What do founders need to send?', 'A pitch deck link, a financial model if you have one, and a few sentences on the company and the round. Share links from Google Drive, DocSend, Dropbox or Notion.'],
  ['How do you review companies?', 'We score every company across eight areas (team, market, product, traction, financials, legal, round terms and data room), five points each. Only companies that pass are listed, with a memo signed off by a named analyst.'],
  ['Who can invest?', 'Investors who pass our checks on identity and investor status. We walk you through this on the intro call.'],
  ['How does the SPV work?', 'Investors in a round pool into one special purpose vehicle, which holds the shares. The founder gets one line on the cap table instead of many.'],
  ['What is the minimum close?', 'Each round has a minimum. Until commitments reach it, no investor money moves to the company.'],
  ['Do you handle SEIS and EIS?', 'Every deal shows its SEIS or EIS status up front. Investors should check their own eligibility with a tax adviser.'],
  ['What does it cost?', 'It depends on your role and the round. We go through it on the intro call, and every fee is set out in the documents before anyone commits.'],
  ['Is my information kept private?', 'Material you send is seen only by the Dealflo team. Deal rooms sit behind an NDA, and every view is logged.'],
];

export function HomeHeader() {
  return (
    <header className="H-top">
      <div className="H-w">
        <a className="H-brand" href="/"><i aria-hidden="true" />Dealflo</a>
        <nav className="H-nav" aria-label="Main"><a href="/#invest">Invest</a><a href="/#raise">Raise</a><a href="/#earn">Earn</a><a href="/#learn">Learn</a><a href="/#tax">Tax relief</a></nav>
        <div className="H-acts"><a href="/login">Log in</a><BookButton className="H-btn sm">Book a call</BookButton></div>
      </div>
    </header>
  );
}

export function HomeFooter() {
  return (
    <footer className="H-foot">
      <div className="H-w">
        <div className="H-fcols">
          <div><a className="H-brand" href="/"><i aria-hidden="true" />Dealflo</a><p className="H-small" style={{ maxWidth: 260, marginTop: 14 }}>The investment platform for UK startups, in partnership with SeedLegals.</p></div>
          <nav aria-label="Platform"><h3>Platform</h3><a href="/#invest">Invest</a><a href="/#raise">Raise</a><a href="/#earn">Earn</a><a href="/#learn">Learn</a><a href="/tax-relief">Tax relief calculator</a></nav>
          <nav aria-label="Who it's for"><h3>Who it&apos;s for</h3><a href="/#raise">Founders</a><a href="/#invest">Investors</a><a href="/#earn">Dealmakers</a><a href="/for/advisors">Advisors</a><a href="/for/students">Students</a></nav>
          <nav aria-label="Get started"><h3>Get started</h3><BookButton>Book an intro call</BookButton><a href="/login">Log in</a><a href="/#faq">Questions</a></nav>
        </div>
        <div className="H-legal">
          <p><b>Capital at risk.</b> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are illiquid: you may not be able to sell them when you want to, or at all. Dividends are rare. Your shareholding may be diluted by later rounds.</p>
          <p>Tax relief depends on your circumstances and on the company keeping its SEIS or EIS status, and the rules can change. Dealflo does not give investment, tax or legal advice. Speak to a qualified adviser before you invest.</p>
          <p>Secondary trades and royalty investments carry their own risks, and there may be no buyer when you want to sell. Companies, people and figures shown on this site are illustrations, not real deals.</p>
          <p className="H-legal-links"><a href="/terms">Terms of use</a><a href="/privacy">Privacy policy</a><a href="/cookies">Cookies</a><a href="/complaints">Complaints</a><a href="/risk">Risk summary</a></p>
          <p>© {new Date().getFullYear()} Dealflo, dealflo.uk</p>
        </div>
      </div>
    </footer>
  );
}

/** The signature round meter, in its homepage form. */
const Meter = ({ hard, soft = 0, min, lg, ticks }: { hard: number; soft?: number; min?: number; lg?: boolean; ticks?: boolean }) => (
  <div className={`H-meter${lg ? ' lg' : ''}`} aria-hidden="true">
    <i style={{ width: `${hard}%` }} />{soft > 0 && <i className="s" style={{ width: `${soft}%` }} />}
    {ticks && [25, 50, 75].map((p) => <u key={p} style={{ left: `${p}%` }} />)}
    {min != null && <b style={{ left: `${min}%` }} />}
  </div>
);

function HeroShot() {
  return (
    <figure style={{ margin: 0 }}>
      <div className="H-shot" role="img" aria-label="Illustration of a deal on Dealflo: Example Co., £96,000 committed of a £150,000 round, Investor Ready 31 out of 40, SEIS eligible.">
        <div className="H-dh"><span className="H-logo">EC</span><div><b>Example Co.</b><small>Payments tools for independent creators</small></div></div>
        <div className="H-chips"><span className="H-chip g">◆ Investor Ready™ 31/40</span><span className="H-chip">SEIS</span><span className="H-chip ok">Memo signed off</span></div>
        <div className="H-amt">£96,000 <span>of £150,000</span></div>
        <Meter hard={64} soft={8} min={40} />
        <div className="H-scale"><span>Committed and soft-circled</span><span>Minimum close £60,000 reached</span></div>
        <div className="H-terms"><div><small>Valuation</small><b>£2m</b></div><div><small>Minimum</small><b>£5,000</b></div><div><small>Closes in</small><b>24 days</b></div></div>
        <span className="H-fake">Sign the NDA to read the memo</span>
      </div>
      <figcaption className="H-cap">Illustration. Not a real company.</figcaption>
    </figure>
  );
}

function InvestShot() {
  const rows: [string, string, string, number, string][] = [
    ['NB', 'Northbank Health', 'Fits your Health, Seed', 72, '12 days left'],
    ['TL', 'Tidal Loop', 'Fits your Climate, SEIS', 41, '30 days left'],
    ['QF', 'Quayfield', 'Fits your Fintech, ticket size', 18, 'New this week'],
  ];
  return (
    <figure style={{ margin: 0 }}>
      <div className="H-shot" role="img" aria-label="Illustration of an investor's dashboard: three matched deals and their tax relief.">
        <b style={{ font: '650 18px/1.2 var(--lf)', fontStretch: '85%' }}>Matched to you</b>
        <div className="H-rows" style={{ marginTop: 6 }}>
          {rows.map(([l, n, why, p, when]) => (
            <div className="H-mrow" key={n}><span className="H-logo">{l}</span><div><b>{n}</b><small>{why}</small></div><div><Meter hard={p} /><em>{when}</em></div></div>
          ))}
        </div>
        <div className="H-facts"><div><small>Estimated tax relief</small><b>£7,500</b></div><div><small>Tax year ends</small><b>5 April</b></div></div>
      </div>
      <figcaption className="H-cap">Illustration. Companies and figures are examples.</figcaption>
    </figure>
  );
}

function RaiseShot() {
  const steps: [string, number][] = [['Viewed', 84], ['Signed NDA', 31], ['Opened data room', 22], ['Soft-circled', 9], ['Committed', 6]];
  return (
    <figure style={{ margin: 0 }}>
      <div className="H-shot" role="img" aria-label="Illustration of a founder's raise: £96,000 of £150,000, with an investor funnel from 84 views to 6 commitments.">
        <div className="H-amt">£96,000 <span>of £150,000</span></div>
        <Meter hard={64} soft={8} min={40} lg ticks />
        <div className="H-scale"><span>£0</span><span>25%</span><span className="on">50%</span><span>75%</span><span>£150k</span></div>
        <div className="H-next">◆ £16,500 more takes you to 75% of the round.</div>
        <ul className="H-fun">{steps.map(([s, n]) => <li key={s}><span>{s}</span><div><i style={{ width: `${(n / 84) * 100}%` }} /></div><b>{n}</b></li>)}</ul>
      </div>
      <figcaption className="H-cap">Illustration of the founder dashboard.</figcaption>
    </figure>
  );
}

function EarnShot() {
  return (
    <figure style={{ margin: 0 }}>
      <div className="H-shot dark" role="img" aria-label="Illustration of a dealmaker's introductions and a payout when a round closes.">
        <b style={{ font: '650 18px/1.2 var(--lf)', fontStretch: '85%' }}>Your introductions</b>
        <div className="H-intro"><span>Founder, fintech<small>Introduced 3 Nov</small></span><span className="H-tag">In review</span></div>
        <div className="H-intro"><span>Founder, climate<small>Introduced 18 Oct</small></span><span className="H-tag">Raising</span></div>
        <div className="H-intro"><span>Founder, health<small>Introduced 2 Sep</small></span><span className="H-tag g">Round closed</span></div>
        <div className="H-paid"><small>Paid to you when the round closed</small><b>£660</b></div>
      </div>
      <figcaption className="H-cap">Illustration. What you earn depends on the deals that close.</figcaption>
    </figure>
  );
}

function LearnShot() {
  const c: [string, string, number][] = [['Reading a cap table', 'Course', 100], ['SEIS and EIS for investors', 'Course', 100], ['Valuing a seed round', 'Course', 60], ['Your first deal analysis', 'Graded by the team', 30]];
  return (
    <figure style={{ margin: 0 }}>
      <div className="H-shot" role="img" aria-label="Illustration of the learning track: courses with progress and a graded deal analysis.">
        <b style={{ font: '650 18px/1.2 var(--lf)', fontStretch: '85%' }}>Your learning</b>
        <div style={{ marginTop: 4 }}>{c.map(([t, k, p]) => <div className="H-course" key={t}><span>{t}<small>{k}</small></span><div className="H-prog" aria-hidden="true"><i style={{ width: `${p}%` }} /></div></div>)}</div>
      </div>
      <figcaption className="H-cap">Illustration of the student track.</figcaption>
    </figure>
  );
}

type Sec = { id: string; tone?: 'mist' | 'navy'; flip?: boolean; title: string; lede: string; items: [string, string][]; cta: ReactNode; shot: ReactNode };

export function Home() {
  const secs: Sec[] = [
    {
      id: 'invest', title: 'Invest in companies that were checked first.', shot: <InvestShot />,
      lede: 'Every company on Dealflo is scored, written up by an analyst and opened in a single round. Tell us what you want to back and we match it to you.',
      items: [['Reviewed deals only', 'A score and a memo before anything is listed.'], ['Deal requests and alerts', 'Say what you want and hear when it goes live.'], ['One SPV per deal', 'Invest alongside others with a minimum close.'], ['Portfolio and tax relief', 'Holdings valued at the latest round, relief tracked to the claim.'], ['Secondary market', 'Buy and sell shares in private companies.'], ['IP royalties', 'Back royalty streams from patents, brands and creative work.']],
      cta: <div className="H-row"><BookButton role="investor" className="H-btn">Book an investor call</BookButton><a className="H-more" href="#tax">See your tax relief</a></div>,
    },
    {
      id: 'raise', tone: 'mist', flip: true, title: 'Raise from investors who have read your memo.', shot: <RaiseShot />,
      lede: 'We make your company investor-ready, write it up the way investors read, and run the round to one clean close. You see who looked, who signed and who committed.',
      items: [['Investor Ready™ score', 'Eight areas, five points each, and what to fix first.'], ['Analyst-signed memo', 'Your company written up properly, once.'], ['Deal room', 'One-click NDA, data room and Q&A, every view logged.'], ['Investor funnel', 'Viewed, signed, opened the room, committed.'], ['Company tools', 'Cap table, treasury, runway and financials.'], ['Investor updates', 'Keep everyone in your round informed in one go.']],
      cta: <div className="H-row"><BookButton role="founder" className="H-btn">Book a founder call</BookButton></div>,
    },
    {
      id: 'earn', tone: 'navy', title: 'Earn when the rounds you bring close.', shot: <EarnShot />,
      lede: 'Dealmakers introduce founders and investors. We do the review, the memo and the paperwork, and pay your share when the round completes. Advisors list their services and work with founders who are getting ready.',
      items: [['Paid introductions', 'A tracked link and credit on every introduction.'], ['Earnings and payouts', 'See what each introduction is worth and request payment.'], ['Advisor services', 'List what you offer, take bookings, invoice founders.'], ['Rewards', 'Leaderboards for the members who bring the most.']],
      cta: <div className="H-row"><BookButton role="dealmaker" className="H-btn light">Book a dealmaker call</BookButton><a className="H-more" href="#tax">Work out your earnings</a><a className="H-more" href="/for/advisors">For advisors</a></div>,
    },
    {
      id: 'learn', flip: true, title: 'Learn venture on live deals.', shot: <LearnShot />,
      lede: 'Courses, graded deal analyses and mentors for students and first-time angels, plus events and a community of people doing the work.',
      items: [['Courses and playbooks', 'From cap tables to closing a round.'], ['Deal analyses', 'Write up live deals and get graded feedback.'], ['Mentors', 'Office hours with operators and investors.'], ['Community', 'Events, members, videos, news and a library.']],
      cta: <div className="H-row"><a className="H-btn" href="/for/students">The student track</a><a className="H-more" href="/signup">Create an account</a></div>,
    },
  ];

  return (
    <div className="H">
      <HomeHeader />
      <main>
        <section className="H-hero">
          <div className="H-w">
            <div>
              <h1 className="H-d1">Private deals, done properly.</h1>
              <p className="H-lede">Dealflo is the investment platform for UK startups. Every company is scored and written up by an analyst before investors see it, every round closes through one SPV, and SEIS and EIS relief is flagged up front.</p>
              <div className="H-row"><BookButton className="H-btn">Book a 20-minute call</BookButton><a className="H-more" href="#invest">See how a deal looks</a></div>
            </div>
            <HeroShot />
          </div>
        </section>

        <div className="H-strip">
          <div className="H-w">
            <span className="H-partner">In partnership with <b>SeedLegals</b></span>
            <span className="H-for">For <a href="#raise">founders</a><a href="#invest">investors</a><a href="#earn">dealmakers</a><a href="/for/advisors">advisors</a><a href="/for/students">students</a></span>
          </div>
        </div>

        {secs.map((s) => (
          <section key={s.id} id={s.id} className={`H-sec${s.tone ? ' ' + s.tone : ''}${s.flip ? ' flip' : ''}`} aria-labelledby={`${s.id}-h`}>
            <div className="H-w">
              <div className="H-copy">
                <h2 className="H-d2" id={`${s.id}-h`}>{s.title}</h2>
                <p className="H-lede">{s.lede}</p>
                <ul className="H-list">{s.items.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
                {s.cta}
              </div>
              <div>{s.shot}</div>
            </div>
          </section>
        ))}

        <section id="tax" className="H-tax" aria-labelledby="tax-h">
          <div className="H-w">
            <div className="H-taxh">
              <h2 className="H-d2" id="tax-h">Up to half of what you invest, back from your tax bill.</h2>
              <p className="H-lede" style={{ fontSize: 17 }}>SEIS gives 50% income tax relief and EIS 30%, and both can be carried back a year, so an investment made before 5 April can cut the bill you pay in January. Dealmakers can work out what their introductions pay. Nothing you type leaves this page.</p>
            </div>
            <Calculators />
          </div>
        </section>

        <section id="how" className="H-how" aria-labelledby="how-h">
          <div className="H-w">
            <h2 className="H-d3" id="how-h">Start with a 20-minute call.</h2>
            <ol className="H-steps">
              <li><b>Send your material</b><span>Deck, model and links for founders. Cheque size and focus for investors. Your network for dealmakers.</span></li>
              <li><b>Pick a time</b><span>Twenty minutes on a weekday, UK time. We read everything before we meet.</span></li>
              <li><b>Meet the team</b><span>On Google Meet. You leave knowing exactly what happens next.</span></li>
            </ol>
            <BookButton className="H-btn">Book a call</BookButton>
          </div>
        </section>

        <section id="faq" className="H-faq" aria-labelledby="faq-h">
          <div className="H-w">
            <h2 className="H-d3" id="faq-h">Questions</h2>
            <div>{FAQ.map(([q, a]) => <details key={q} className="H-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
          </div>
        </section>

        <section className="H-end" aria-label="Book a call">
          <div className="H-w">
            <h2 className="H-d2">Where private deals get done.</h2>
            <BookButton className="H-btn gold">Book a 20-minute call</BookButton>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}
