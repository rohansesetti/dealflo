import { PublicFooter, PublicHeader, RiskBar } from './PublicFrame';
import { MarketPhone, ScoreCard } from './LivePictures';
import { DealView, RaiseView, SignOffCard } from './DealPictures';
import { Partner } from './Partner';
import { End, Faq } from './Site';

// The full story, at /how-it-works (the homepage itself is Landing.tsx): investors first, then founders, then one band for partners.
// Order: what it is, why trust it, the product, what checked means, tax relief, founders, partners, questions, join.
// Every deal, person and figure in the pictures is an illustration and is labelled as one:
// real deal figures on a public page would be a financial promotion and need sign-off first.

const FAQ: [string, string][] = [
  ['Who can invest?', 'People who pass our checks on identity and investor status, such as high net worth and sophisticated investors. We walk you through it on the call.'],
  ['How do you review a deal?', 'We score it across eight areas, from the team and market to the legals and round terms. Only deals that pass are listed, each with a memo from our team.'],
  ['What is an SPV?', 'A company set up to hold one investment. Everyone in a round invests through it together, so the founder has one shareholder to deal with instead of dozens.'],
  ['What does it cost?', 'It depends on your role and the deal. We go through it on the call, and every fee is set out in the documents before anyone commits.'],
];

const CHECKS: [string, string][] = [
  ['We read everything', 'Deck, accounts, forecast and legals, scored across eight areas.'],
  ['We test the numbers', 'Figures on the page are checked against the company’s own documents.'],
  ['We write down the risks', 'They sit next to the highlights, not in the small print.'],
  ['We put it in writing', 'Every listed deal comes with a review memo from our team.'],
  ['Tax status is handled', 'We check for HMRC’s advance assurance upfront, then chase each SEIS3 or EIS3 certificate after the round.'],
  ['Your money waits', 'Nothing moves until the round reaches its minimum.'],
];

/** Only claims we can back up. Once there's real volume, swap one for a figure such as the share of applications that go live. */
const TRUST: [string, string][] = [
    ['Vetted by our team', 'Every deal checked across eight areas'],
  ['Advance assurance checked', 'HMRC’s letter, before a SEIS or EIS round opens'],
  ['One clean SPV', 'One vehicle for each deal, and a yearly tax pack'],
];

export function HowItWorks() {
  return (
    <div className="H">
      <RiskBar />
      <PublicHeader dark at="/how-it-works" />
      <main>
        <section className="H-hero" aria-labelledby="hero-h">
          <div className="H-w">
            <div className="H-hcopy">
              <h1 className="H-d1" id="hero-h">See a deal before you join.</h1>
              <p className="H-lede">Here’s what our team checks, what you see as an investor, how SEIS and EIS relief is handled, and how founders raise.</p>
              <div className="H-row"><a className="H-btn light" href="/signup">Create your account</a><a className="H-more" href="#invest">View a sample deal</a></div>
              <p className="H-with">In partnership with <Partner onNavy /></p>
            </div>
            <div className="H-device"><MarketPhone /><SignOffCard /></div>
          </div>
        </section>

        <section className="H-trust" aria-label="Why investors use Dealflo"><ul className="H-w"><li><Partner /><span>Our partner on UK startup rounds</span></li>{TRUST.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul></section>

        <section id="invest" className="H-sec mist" aria-labelledby="invest-h">
          <div className="H-w">
            <h2 className="H-d2" id="invest-h">The whole deal on one page.</h2>
            <figure className="H-show"><DealView /><figcaption className="H-cap">A sample company. Not a real deal.</figcaption></figure>
            <div className="H-split H-after">
              <div><h3 className="H-d3" id="check-h">What “checked” means.</h3><p className="H-sub">Passing our review doesn’t make a deal safe. It means you decide with the facts in front of you.</p><p className="H-next"><a className="H-pill" href="/for/investors">See how investing works</a></p><ScoreCard /></div>
              <ol className="H-checks">{CHECKS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
            </div>
          </div>
        </section>

        <section className="H-sec" aria-labelledby="tax-h">
          <div className="H-w"><div className="H-panel H-split">
            <div>
              <h2 className="H-d2" id="tax-h">Built for UK tax-efficient investing.</h2>
              <p className="H-sub">Early-stage deals can qualify for SEIS, with 50% income tax relief, or EIS, with 30%. We check the paperwork before a round opens and follow it through until you can claim.</p>
              <p className="H-next"><a className="H-pill" href="/seis">SEIS and EIS on Dealflo</a></p>
            </div>
            <div>
              <ol className="H-infra">
                <li><b>Before the round</b><span>We ask the company for HMRC’s advance assurance and show its status on the deal.</span></li>
                <li><b>After the round</b><span>The company files with HMRC. We chase it, so you don’t have to.</span></li>
                <li><b>When you claim</b><span>Your dashboard tracks each SEIS3 and EIS3, and puts the figures in one tax pack for your accountant.</span></li>
              </ol>
              <p className="H-small">Tax relief depends on your circumstances and on the company keeping its status.</p>
            </div>
          </div></div>
        </section>

        <section id="raise" className="H-sec mist" aria-labelledby="raise-h">
          <div className="H-w H-aside">
            <div>
              <h2 className="H-d2" id="raise-h">Send a deck. Get a page investors read.</h2>
              <p className="H-sub">We pull out the numbers, write the brief and check it with you. You get one line on your cap table.</p>
              <p className="H-next"><a className="H-pill" href="/for/founders">See how raising works</a></p>
            </div>
            <figure className="H-show"><RaiseView /><figcaption className="H-cap">An illustration of what we read from a deck.</figcaption></figure>
          </div>
        </section>

        <section id="partners" className="H-pband" aria-label="For partners">
          <div className="H-w"><div className="H-pcard"><div><h2 className="H-d3">Introducing clients or founders?</h2><p>Accountants, wealth advisers and introducers use Dealflo to show clients reviewed private deals, with SEIS and EIS tracking and a tax pack built in.</p></div><a className="H-pill" href="/for/partners">Explore the partner programme</a></div></div>
        </section>

        <Faq items={FAQ} />
        <End title="Take a look inside." text="Create a free account and complete the investor checks to see live deals, our review memos and data rooms. No commitment required." signup="/signup?role=investor" role="investor" />
      </main>
      <PublicFooter />
    </div>
  );
}
