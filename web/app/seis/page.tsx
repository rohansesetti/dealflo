import type { Metadata } from 'next';
import { BookButton } from '@/components/BookButton';
import { HomeFooter, HomeHeader, RiskBar } from '@/components/Home';
import { PhoneView } from '@/components/HomeShots';
import { TaxCalculator } from '@/components/TaxCalculator';
import { TaxClock } from '@/components/TaxClock';

// The SEIS and EIS campaign page (dealflo.uk/seis). No real deal figures here: the calculator is generic.
export const metadata: Metadata = {
  title: 'SEIS and EIS investing · Dealflo',
  description: 'Back checked UK startups with 50% SEIS or 30% EIS income tax relief. Work out what an investment could take off your tax bill.',
};

const FAQ: [string, string][] = [
  ['What is the difference between SEIS and EIS?', 'SEIS is for the youngest companies: 50% income tax relief on up to £200,000 a year. EIS is for larger ones: 30% on up to £1m a year, or £2m if the rest goes into knowledge-intensive companies.'],
  ['Can I use it against last year’s tax?', 'Yes. You can treat some or all of the investment as made in the previous tax year, as long as you had room under that year’s limit.'],
  ['How long do I have to hold the shares?', 'At least three years. Sell sooner, or if the company loses its status, and HMRC can take the relief back.'],
  ['What if the company fails?', 'You can lose the money you put in. Loss relief can set what you lost, after income tax relief, against your income or gains.'],
];

export default function SeisPage() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader dark />
      <main>
        <section className="H-hero" aria-labelledby="seis-h">
          <div className="H-w">
            <div className="H-hcopy">
              <h1 className="H-d1" id="seis-h">Back a UK startup. Get up to half back in tax relief.</h1>
              <p className="H-lede">SEIS gives you 50% of what you invest back as income tax relief, and EIS gives 30%. We check the companies, work out your relief and track the certificates.</p>
              <div className="H-row"><BookButton role="investor" className="H-btn light">Book an investor call</BookButton><a className="H-more" href="#calculator">Work out your relief</a></div>
              <p className="H-with">In partnership with <b>SeedLegals</b></p>
            </div>
            <figure className="H-phones one">
              <div className="front"><PhoneView tax /></div>
              <figcaption>A sample company, not a real deal. The loss figure is for a 45% taxpayer.</figcaption>
            </figure>
          </div>
        </section>
        <TaxClock />
        <section id="calculator" className="H-sec" aria-labelledby="calc-h">
          <div className="H-w">
            <h2 className="H-d2" id="calc-h">What would you get back?</h2>
            <p className="H-sub" style={{ marginBottom: 44 }}>Put in your own numbers. Nothing you type leaves this page.</p>
            <TaxCalculator />
          </div>
        </section>
        <section className="H-sec mist" aria-labelledby="claim-h">
          <div className="H-w">
            <h2 className="H-d2" id="claim-h">How you claim it.</h2>
            <ul className="H-three">
              <li><b>Invest</b><span>Each deal shows its SEIS or EIS status up front. Shares issued by 5 April count for this tax year.</span></li>
              <li><b>Get your certificate</b><span>The company sends an SEIS3 or EIS3 form once HMRC approves it. We chase it and store it for you.</span></li>
              <li><b>Claim</b><span>Add it to your tax return, or ask HMRC to change your tax code or last year’s bill.</span></li>
            </ul>
          </div>
        </section>
        <section className="H-faq" aria-labelledby="sfaq-h">
          <div className="H-w">
            <div><h2 className="H-d3" id="sfaq-h">Questions</h2><p style={{ marginTop: 20 }}><a className="H-more" href="/guides">Read all the guides</a></p></div>
            <div>{FAQ.map(([q, a]) => <details key={q} className="H-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}
