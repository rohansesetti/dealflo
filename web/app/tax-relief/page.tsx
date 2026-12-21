import type { Metadata } from 'next';
import { TaxCalculator } from '@/components/TaxCalculator';
import { BookButton } from '@/components/BookButton';

// Public page for campaign links (dealflo.uk/tax-relief). No deal figures here: the calculator is generic.
export const metadata: Metadata = {
  title: 'SEIS and EIS tax relief calculator · Dealflo',
  description: 'Work out what an SEIS or EIS investment could take off your income tax, including carrying relief back against last year’s bill.',
};

export default function TaxReliefPage() {
  return (
    <div className="TXP">
      <header className="TXP-top">
        <a href="/" className="L-brand" aria-label="Dealflo home"><span className="L-dia" style={{ background: '#C9A227' }} /><span className="L-h" style={{ fontSize: 20, fontWeight: 700 }}>Dealflo</span></a>
        <span style={{ display: 'flex', gap: 16, alignItems: 'center' }}><a href="/login">Log in</a><BookButton role="investor" className="L-btn L-sm L-gold">Book a call</BookButton></span>
      </header>
      <main className="TXP-main">
        <h1>What could SEIS or EIS take off your tax bill?</h1>
        <p className="TXP-lead">SEIS gives 50% income tax relief and EIS gives 30%. Both can be carried back a year, so investing before 5 April can reduce the bill you pay in January. Put in your numbers below: nothing you type leaves this page.</p>
        <TaxCalculator />
        <ol className="TXP-how">
          <li><b>1. Pick a deal</b>Every company on Dealflo is reviewed first, with its SEIS or EIS status shown up front.</li>
          <li><b>2. Invest before 5 April</b>Shares issued by then can be claimed against this tax year or carried back to last year.</li>
          <li><b>3. Claim with your certificate</b>The company sends an SEIS3 or EIS3 certificate. You claim on your tax return, or ask HMRC to adjust last year.</li>
        </ol>
        <p className="TXP-risk"><strong>Capital at risk.</strong> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are hard to sell. Tax relief depends on your circumstances and on the company keeping its qualifying status, and the rules can change. Dealflo does not give tax or investment advice: speak to a tax adviser.</p>
      </main>
    </div>
  );
}
