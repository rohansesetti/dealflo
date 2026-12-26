import { BookButton } from './BookButton';
import { DealView, EarnView, MarketPhone, PhoneView, RaiseView } from './HomeShots';

// Public homepage: private investing as a whole. SEIS and EIS have their own page at /seis.
// Every deal, person and figure in the pictures is an illustration and is labelled as one:
// real deal figures on a public page would be a financial promotion and need sign-off first.

const FAQ: [string, string][] = [
  ['Who can invest?', 'People who pass our checks on identity and investor status, such as high net worth and sophisticated investors. We walk you through it on the call.'],
  ['How do you review a deal?', 'We score it across eight areas, from the team and market to the legals and round terms. Only deals that pass are listed, each with a memo signed off by a named analyst.'],
  ['What is an SPV?', 'A company set up to hold one investment. Everyone in a round invests through it together, so the founder has one shareholder to deal with instead of dozens.'],
  ['What does it cost?', 'It depends on your role and the deal. We go through it on the call, and every fee is set out in the documents before anyone commits.'],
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
        <nav className="H-nav" aria-label="Main"><a href="/#invest">Investors</a><a href="/#raise">Founders</a><a href="/#partners">Partners</a><a href="/seis">SEIS and EIS</a></nav>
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
          <div><a className="H-brand" href="/"><i aria-hidden="true" />Dealflo</a><p className="H-small" style={{ maxWidth: 260, marginTop: 14 }}>Private investing, checked first. In partnership with SeedLegals.</p></div>
          <nav aria-label="Platform"><h3>Platform</h3><a href="/#invest">Investors</a><a href="/#raise">Founders</a><a href="/#partners">Partners</a><a href="/seis">SEIS and EIS</a><a href="/guides">Guides</a></nav>
          <nav aria-label="Get started"><h3>Get started</h3><BookButton>Book a call</BookButton><a href="/login">Log in</a><a href="/#faq">Questions</a></nav>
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

export function Home() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader dark />
      <main>
        <section className="H-hero" aria-labelledby="hero-h">
          <div className="H-w">
            <div className="H-hcopy">
              <h1 className="H-d1" id="hero-h">Private deals, checked before you see them.</h1>
              <p className="H-lede">Invest in startups, growth companies, property and sport. We review every deal, and you join each round through a single SPV.</p>
              <div className="H-row"><BookButton role="investor" className="H-btn light">Book an investor call</BookButton><a className="H-more" href="#raise">Raise on Dealflo</a></div>
              <p className="H-with">In partnership with <b>SeedLegals</b></p>
            </div>
            <figure className="H-phones">
              <div className="back" aria-hidden="true"><PhoneView /></div>
              <div className="front"><MarketPhone /></div>
              <figcaption>Sample deals. Not real offers.</figcaption>
            </figure>
          </div>
        </section>

        <section id="invest" className="H-sec" aria-labelledby="invest-h">
          <div className="H-w">
            <h2 className="H-d2" id="invest-h">The whole deal on one page.</h2>
            <figure className="H-show"><DealView /><figcaption className="H-cap">A sample company. Not a real deal.</figcaption></figure>
            <ul className="H-three">
              <li><b>Checked</b><span>Our analysts test the figures against the deck and accounts, and put the risks next to the highlights.</span></li>
              <li><b>Pooled</b><span>Everyone invests through one SPV. No money moves until the round reaches its minimum.</span></li>
              <li><b>Tracked</b><span>Updates, documents and valuations stay in your portfolio, with a secondary market if you want to sell.</span></li>
            </ul>
          </div>
        </section>

        <section className="H-sec mist" aria-label="For founders and partners">
          <div className="H-w H-duo">
            <article id="raise">
              <h2 className="H-d3">Send a deck. Get a page investors read.</h2>
              <p>We pull out the numbers, write the brief and check it with you. You get one line on your cap table.</p>
              <BookButton role="founder" className="H-pill">Book a founder call</BookButton>
              <RaiseView />
            </article>
            <article id="partners">
              <h2 className="H-d3">Introduce a deal. Get paid when it closes.</h2>
              <p>For dealmakers, accountants and advisers. We do the review, the paperwork and the SPV.</p>
              <BookButton role="dealmaker" className="H-pill">Book a partner call</BookButton>
              <EarnView />
            </article>
            <p className="H-cap">Illustrations. What a partner earns depends on their agreement and the deals that close.</p>
          </div>
        </section>

        <a className="H-taxline" href="/seis"><span className="H-w"><b>Pay UK tax? Some deals come with up to 50% income tax relief.</b><span>SEIS and EIS on Dealflo <i aria-hidden="true">→</i></span></span></a>

        <section id="faq" className="H-faq" aria-labelledby="faq-h">
          <div className="H-w">
            <h2 className="H-d3" id="faq-h">Questions</h2>
            <div>{FAQ.map(([q, a]) => <details key={q} className="H-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
          </div>
        </section>

        <section className="H-end" aria-labelledby="end-h">
          <div className="H-w">
            <h2 className="H-d1" id="end-h">Start with twenty minutes.</h2>
            <div><p className="H-lede">Send us your details, pick a time, and meet the team on Google Meet. We read everything first.</p><BookButton className="H-btn light">Book a call</BookButton></div>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}
