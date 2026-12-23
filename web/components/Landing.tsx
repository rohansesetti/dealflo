import { BookButton } from './BookButton';
import { LandingBody } from './LandingBody';

// Illustrative content only. Everything shown about a deal here is an example, and is labelled as one:
// real deal figures on a public page are a financial promotion and need sign-off before they go live.
const EXAMPLE = { company: 'Example Co.', tagline: 'Payments tools for independent creators', sector: 'Media', relief: 'SEIS', round: '£150k', cap: '£2M', score: 31, raisedPct: 64 };
const FEED: [string, string, string][] = [
  ['◆', 'A fintech company earned Investor Ready™', '#C9A227'],
  ['+', 'A climate company opened a seed round', '#0A1628'],
  ['Q', 'A founder answered an investor question', '#7A5B00'],
  ['✓', 'An angel signed the NDA for a health round', '#5A6372'],
  ['◆', 'A B2B software memo was signed off', '#C9A227'],
  ['+', 'A media company opened a pre-seed round', '#0A1628'],
];

const FEATURES = ['Analyst-signed memos', 'One-click NDA', 'Founder Q&A', 'Data room per deal', 'SEIS / EIS flagged', 'One SPV per deal', 'Minimum close protection', 'Tracked introductions'];

const RoleLinks = () => (
  <span className="L-links" style={{ justifyContent: 'center' }}>
    <BookButton role="founder" plain>I&apos;m raising</BookButton>
    <span className="L-dot" />
    <BookButton role="investor" plain>I&apos;m investing</BookButton>
    <span className="L-dot" />
    <BookButton role="dealmaker" plain>I make introductions</BookButton>
  </span>
);

const Brand = ({ small }: { small?: boolean }) => (
  <span className="L-brand">
    <span className="L-dia" style={{ background: '#C9A227', ...(small ? { width: 9, height: 9 } : {}) }} />
    <span className="L-h" style={{ fontSize: small ? 18 : 20, fontWeight: 700, color: small ? '#F2F0EA' : undefined }}>Dealflo</span>
  </span>
);

export function Landing() {
  return (
    <div className="L-root">
      <BookButton className="M-ann"><span className="M-ann-b">New</span><span>Founders, investors and dealmakers: book a 20-minute intro call</span><span aria-hidden="true">→</span></BookButton>
      <div className="M-stick">
        <header className="L-top">
            <Brand />
            <nav aria-label="Homepage" className="L-nav">
              <a href="#product">Why Dealflo</a><a href="#everything">Features</a><a href="#who">Who it&apos;s for</a><a href="#how">How it works</a><a href="#tax">Calculators</a><a href="#faq">FAQ</a>
            </nav>
            <span style={{ display: 'flex', gap: 8 }}><a className="L-btn L-sm L-ghost" href="/login">Log in</a><BookButton className="L-btn L-sm L-light">Book a call</BookButton></span>
          </header>
      </div>
      <section className="L-hero2">
        <div className="L-bg" aria-hidden="true"><span className="L-grid" /><span className="L-glow L-g1" /><span className="L-glow L-g2" /></div>

        <div className="L-wrap L-hc">
          <a className="L-pill L-in1" href="#product"><span className="L-pill-new">New</span><span>Every deal comes with an analyst-signed memo</span><span aria-hidden="true">→</span></a>
          <h1 className="L-h L-big2 L-in2">
            <span className="L-grad">Where private deals<br />get </span>
            <span className="L-rot" aria-hidden="true"><i>done.</i><i>funded.</i><i>closed.</i></span>
            <span className="sr">done.</span>
          </h1>
          <p className="L-sub L-in3">The investment platform for UK startups. Founders get reviewed and written up as a memo. Investors only see deals that pass. Dealmakers get paid when rounds close.</p>
          <div className="L-ctas L-in4">
            <BookButton className="L-btn L-gold L-shine">Book an intro call →</BookButton>
            <a className="L-btn L-outline" href="#how">See how it works</a>
          </div>
          <div className="L-in4"><RoleLinks /></div>
          <div className="L-trust L-in4"><span><b>Analyst-reviewed</b> deals only</span><span><b>SEIS / EIS</b> flagged</span><span><b>1 SPV</b> per deal</span><span><b>UK</b> startups</span></div>
        </div>

        <div className="L-wrap L-stagew L-in5">
          <div className="L-stage">
            <div className="L-winbar2"><span aria-hidden="true"><i /><i /><i /></span><span>dealflo.uk · illustrative example</span></div>
            <div className="L-sgrid">
              <div className="L-dealcard">
                <div className="L-dc-top"><span className="L-logo">EC</span><span><b>{EXAMPLE.company}</b><br /><small>{EXAMPLE.tagline}</small></span></div>
                <div className="L-chips"><span className="L-chip L-chip-g">◆ Investor Ready™</span><span className="L-chip">{EXAMPLE.relief}</span><span className="L-chip">{EXAMPLE.sector}</span></div>
                <div className="L-terms"><span><small>Round</small><b>{EXAMPLE.round}</b></span><span><small>Cap</small><b>{EXAMPLE.cap}</b></span><span><small>Score</small><b>{EXAMPLE.score}/40</b></span></div>
                <div className="L-prog">
                  <span className="L-prog-bar"><i style={{ ['--to' as string]: `${EXAMPLE.raisedPct}%` }} /></span>
                  <span className="L-prog-l"><span>Example round</span><span>{EXAMPLE.raisedPct}% committed</span></span>
                </div>
                <span className="L-fakebtn">Commit to the round</span>
              </div>
              <div className="L-feedw">
                <span className="L-feedh">How deals move</span>
                <div className="L-feed"><ul>{[...FEED, ...FEED].map(([icon, text, bg], i) => <li key={i}><span className="L-fi" style={{ background: bg }}>{icon}</span><span>{text}</span></li>)}</ul></div>
              </div>
            </div>
            <span className="L-float L-f1">✓ NDA signed in one click</span>
            <span className="L-float L-f2">◆ Memo signed off by an analyst</span>
            <span className="L-float L-f3">◇ Minimum close reached</span>
          </div>
        </div>
        <div className="L-mq" aria-label="What's included"><div className="L-mq-t">{[...FEATURES, ...FEATURES, ...FEATURES].map((f, i) => <span className="L-mq-i" key={i}><b>{f}</b></span>)}</div></div>
      </section>

      <section className="M-partner" aria-label="Partner">
        <div className="L-wrap"><span>In partnership with</span><b>SeedLegals</b><small>Legal partner</small></div>
      </section>

      <LandingBody />
    </div>
  );
}
