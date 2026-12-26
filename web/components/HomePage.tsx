import { HomeFooter, HomeHeader, RiskBar } from './Home';
import { DealView, MarketPhone, PhoneView, RaiseView } from './HomeShots';
import { End, Faq, GuideLinks, Join } from './Site';

// Public homepage, for the two people a round needs: an investor and a founder. Everyone else gets one line or a footer link.
// Order: what it is, which one are you, proof, the founder's side, tax, reading, questions, join.
// Every deal, person and figure in the pictures is an illustration and is labelled as one:
// real deal figures on a public page would be a financial promotion and need sign-off first.

const FAQ: [string, string][] = [
  ['Who can invest?', 'People who pass our checks on identity and investor status, such as high net worth and sophisticated investors. We walk you through it on the call.'],
  ['How do you review a deal?', 'We score it across eight areas, from the team and market to the legals and round terms. Only deals that pass are listed, each with a memo signed off by a named analyst.'],
  ['What is an SPV?', 'A company set up to hold one investment. Everyone in a round invests through it together, so the founder has one shareholder to deal with instead of dozens.'],
  ['What does it cost?', 'It depends on your role and the deal. We go through it on the call, and every fee is set out in the documents before anyone commits.'],
];

const CHECKS: [string, string][] = [
  ['We read everything', 'Deck, accounts, forecast and legals, scored across eight areas.'],
  ['We test the numbers', 'Figures on the page are checked against the company’s own documents.'],
  ['We write down the risks', 'They sit next to the highlights, not in the small print.'],
  ['Someone signs it off', 'Every listed deal has a memo with a named analyst on it.'],
  ['Your money waits', 'Nothing moves until the round reaches its minimum.'],
];

const START = ['checks-before-you-invest', 'seis-vs-eis', 'first-funding-round'];

export function Home() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader dark at="/" />
      <main>
        <section className="H-hero" aria-labelledby="hero-h">
          <div className="H-w">
            <div className="H-hcopy">
              <h1 className="H-d1" id="hero-h">Private deals, checked before you see them.</h1>
              <p className="H-lede">Invest in startups, growth companies, property and sport. We review every deal, and you join each round through a single SPV.</p>
              <Join signup="/signup" light />
              <p className="H-with">In partnership with <b>SeedLegals</b></p>
            </div>
            <figure className="H-phones">
              <div className="back" aria-hidden="true"><PhoneView /></div>
              <div className="front"><MarketPhone /></div>
              <figcaption>Sample deals. Not real offers.</figcaption>
            </figure>
          </div>
        </section>

        <section className="H-sec" aria-labelledby="doors-h">
          <div className="H-w">
            <h2 className="H-d2" id="doors-h">What brings you here?</h2>
            <ul className="H-doors two">
              <li><h3>I want to invest</h3><p>See the numbers, the risks and the documents before you decide.</p><a className="H-btn" href="/signup?role=investor">Join as an investor</a><a className="H-more" href="/for/investors">How investing works</a></li>
              <li><h3>I’m raising money</h3><p>Turn your deck into a page investors read, and find out what to fix.</p><a className="H-btn" href="/signup?role=founder">Join as a founder</a><a className="H-more" href="/for/founders">How raising works</a></li>
            </ul>
            <p id="partners" className="H-also">Introducing founders or clients? <a className="H-more" href="/for/partners">See how partners work with us</a></p>
          </div>
        </section>

        <section id="invest" className="H-sec mist" aria-labelledby="invest-h">
          <div className="H-w">
            <h2 className="H-d2" id="invest-h">The whole deal on one page.</h2>
            <figure className="H-show"><DealView /><figcaption className="H-cap">A sample company. Not a real deal.</figcaption></figure>
            <div className="H-split H-after">
              <div><h3 className="H-d3" id="check-h">What “checked” means.</h3><p className="H-sub">Passing our review doesn’t make a deal safe. It means you decide with the facts in front of you.</p><p className="H-next"><a className="H-pill" href="/for/investors">See how investing works</a></p></div>
              <ol className="H-checks">{CHECKS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
            </div>
          </div>
        </section>

        <section id="raise" className="H-sec" aria-labelledby="raise-h">
          <div className="H-w H-aside">
            <div>
              <h2 className="H-d2" id="raise-h">Send a deck. Get a page investors read.</h2>
              <p className="H-sub">We pull out the numbers, write the brief and check it with you. You get one line on your cap table.</p>
              <p className="H-next"><a className="H-pill" href="/for/founders">See how raising works</a></p>
            </div>
            <figure className="H-show"><RaiseView /><figcaption className="H-cap">An illustration of what we read from a deck.</figcaption></figure>
          </div>
        </section>

        <a className="H-taxline" href="/seis"><span className="H-w"><b>Pay UK tax? Some deals come with up to 50% income tax relief.</b><span>SEIS and EIS on Dealflo <i aria-hidden="true">→</i></span></span></a>

        <section className="H-sec H-reading" aria-labelledby="learn-h">
          <div className="H-w H-split">
            <div><h2 className="H-d2" id="learn-h">New to this? Start here.</h2><p className="H-sub">Plain-English guides, calculators and checklists. No account needed.</p><p className="H-next"><a className="H-pill" href="/learn">See all guides and tools</a></p></div>
            <GuideLinks slugs={START} />
          </div>
        </section>

        <Faq items={FAQ} />
        <End title="Take a look inside." text="It takes a few minutes to join, and it doesn’t commit you to anything. Prefer to talk first? Book a call with the team." signup="/signup" />
      </main>
      <HomeFooter />
    </div>
  );
}
