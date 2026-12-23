import type { ReactNode } from 'react';
import { BookButton } from './BookButton';
import { TaxCalculator } from './TaxCalculator';
import { HomeHero, TaxClock } from './HomeHero';
import { AnatomyView, EarnView, RaiseView } from './HomeShots';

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

/** The UK's standard risk line for high-risk investments, kept above everything on the homepage. */
export function RiskBar() {
  return <p className="H-riskbar">Don’t invest unless you’re prepared to lose all the money you invest. This is a high-risk investment and you are unlikely to be protected if something goes wrong. <a href="/risk">Take 2 minutes to learn more</a>.</p>;
}

export function HomeHeader({ dark }: { dark?: boolean }) {
  return (
    <header className={`H-top${dark ? ' dark' : ''}`}>
      <div className="H-w">
        <a className="H-brand" href="/"><i aria-hidden="true" />Dealflo</a>
        <nav className="H-nav" aria-label="Main"><a href="/#invest">Investors</a><a href="/#raise">Founders</a><a href="/#earn">Dealmakers</a><a href="/#tax">Tax relief</a><a href="/for/students">Learn</a></nav>
        <div className="H-acts"><a className="H-pill sm" href="/login">Log in</a><BookButton className={`H-btn sm${dark ? ' light' : ''}`}>Book a call</BookButton></div>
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
          <nav aria-label="Platform"><h3>Platform</h3><a href="/#invest">Invest</a><a href="/#raise">Raise</a><a href="/#earn">Earn</a><a href="/for/students">Learn</a><a href="/tax-relief">Tax relief calculator</a></nav>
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

const NOTES: [string, string, string][] = [
  ['brief', 'The deal in 60 seconds', 'Written from the pitch deck in plain English and edited by the founder. No hype, and the company’s claims are shown as its claims.'],
  ['numbers', 'Figures checked against the deck', 'Key numbers and revenue come from the deck or straight from the company’s accounts, and our analysts check them. Forecasts are marked as forecasts.'],
  ['risks', 'Risks as clear as the highlights', 'What could go wrong sits right next to why investors are interested, not buried at the bottom.'],
  ['round', 'One round, one SPV', 'Everyone invests together through one SPV. No money moves to the company until the round reaches its minimum.'],
  ['relief', 'Your relief, worked out', 'What you’d get back under SEIS or EIS, and the most you could lose, before you commit a penny.'],
  ['after', 'After you invest', 'Certificates tracked for your tax return, your portfolio valued at the latest round, and a secondary market when you want to sell.'],
];

const SECTIONS: { id: string; h: string; sub: string; points: string[]; cta: ReactNode; view: ReactNode; cap: string }[] = [
  { id: 'raise', h: 'Turn your deck into a page investors read.', sub: 'Upload your pitch deck. We pull out the numbers and write a plain-English brief for you to edit, then our team checks it.', points: ['Investor Ready™ score and what to fix first', 'One-click NDA, data room and Q&A, every view logged', 'No money moves until the round reaches its minimum', 'One SPV line on your cap table'], cta: <BookButton role="founder" className="H-pill">Book a founder call</BookButton>, view: <RaiseView />, cap: 'A sample company, to show the founder’s view.' },
  { id: 'earn', h: 'Introduce a deal. Get paid when it closes.', sub: 'Bring founders and investors to Dealflo. We do the review, the paperwork and the SPV, and pay your share when a round you introduced completes.', points: ['A tracked link and credit on every introduction', 'Accountants and planners get a relief planner and gains finder', 'Run your own syndicate with your own carry', 'Advisers and students welcome too'], cta: <BookButton role="dealmaker" className="H-pill">Book a dealmaker call</BookButton>, view: <EarnView />, cap: 'An illustration. What you earn depends on your agreement and the deals that close.' },
];

const PROOF: [string, string][] = [
  ['50%', 'SEIS income tax relief, on up to £200,000 a year'],
  ['30%', 'EIS income tax relief, on up to £1m a year, or £2m in knowledge-intensive companies'],
  ['SeedLegals', 'Our partner, bringing UK startups and their investors to Dealflo'],
];

export function Home() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader dark />
      <main>
        <HomeHero />
        <TaxClock />

        <section id="invest" className="H-sec" aria-labelledby="anat-h">
          <div className="H-w">
            <div className="H-sech">
              <div><h2 className="H-d2" id="anat-h">What an investor sees.</h2><p className="H-sub">Every company gets the same page, built from its deck and accounts and checked by our team. Point at any part to see what’s behind it.</p></div>
              <BookButton role="investor" className="H-pill">Book an investor call</BookButton>
            </div>
            <div className="H-anatgrid">
              <figure className="H-anatfig"><AnatomyView /><figcaption className="H-cap">A sample company, to show the page. Not a real deal.</figcaption></figure>
              <ul className="H-notes">{NOTES.map(([k, t, d]) => <li key={k} data-note={k} tabIndex={0}><b>{t}</b><span>{d}</span></li>)}</ul>
            </div>
          </div>
        </section>

        {SECTIONS.map((x, i) => (
          <section key={x.id} id={x.id} className={`H-sec${i % 2 ? '' : ' mist'}`} aria-labelledby={`${x.id}-h`}>
            <div className="H-w">
              <div className="H-sech">
                <div><h2 className="H-d2" id={`${x.id}-h`}>{x.h}</h2><p className="H-sub">{x.sub}</p></div>
                {x.cta}
              </div>
              <div className="H-split">
                <ul className="H-points">{x.points.map((p) => <li key={p}>{p}</li>)}</ul>
                <figure className="H-panel">{x.view}<figcaption className="H-cap">{x.cap}</figcaption></figure>
              </div>
            </div>
          </section>
        ))}

        <section id="tax" className="H-tax" aria-labelledby="tax-h">
          <div className="H-w">
            <div className="H-taxh">
              <h2 className="H-d2" id="tax-h">Up to half of it back from your tax bill.</h2>
              <p className="H-lede" style={{ fontSize: 17 }}>SEIS gives 50% income tax relief and EIS 30%, and both can be carried back a year, so an investment made before 5 April can cut the bill you pay in January. Nothing you type leaves this page.</p>
            </div>
            <TaxCalculator />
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

        <section className="H-end" aria-labelledby="end-h">
          <div className="H-w">
            <h2 className="H-d2" id="end-h">Backing UK startups, made simple.</h2>
            <div className="H-proof">
              {PROOF.map(([n, t]) => <div key={n}><b className={/\d/.test(n) ? undefined : 'w'}>{n}</b><span>{t}</span></div>)}
              <BookButton className="H-proofcta"><span>Book a call<small>Twenty minutes on Google Meet</small></span><i aria-hidden="true">→</i></BookButton>
            </div>
            <p className="H-small">Tax relief figures are the 2026–27 limits. Relief depends on your circumstances and the company keeping its status.</p>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}
