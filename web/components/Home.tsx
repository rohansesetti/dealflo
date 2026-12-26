import { BookButton } from './BookButton';

// The header, footer and risk line on every public page. The homepage itself is in HomePage.tsx.

/** The UK's standard risk line for high-risk investments, kept above everything on the homepage. */
export function RiskBar() {
  return <p className="H-riskbar">Don’t invest unless you’re prepared to lose all the money you invest. This is a high-risk investment and you are unlikely to be protected if something goes wrong. <a href="/risk">Take 2 minutes to learn more</a>.</p>;
}

/** The public site's pages, in menu order. */
const MENU: [string, string][] = [['/for/investors', 'Investors'], ['/for/founders', 'Founders'], ['/for/partners', 'Partners'], ['/seis', 'SEIS and EIS'], ['/guides', 'Guides']];

/** at marks the page you're on; signup sends the button to the right kind of account. */
export function HomeHeader({ dark, at, signup = '/signup' }: { dark?: boolean; at?: string; signup?: string }) {
  const links = MENU.map(([h, l]) => <a key={h} href={h} aria-current={h === at ? 'page' : undefined}>{l}</a>);
  return (
    <header className={`H-top${dark ? ' dark' : ''}`}>
      <div className="H-w">
        <a className="H-brand" href="/"><i aria-hidden="true" />Dealflo</a>
        <nav className="H-nav" aria-label="Main">{links}</nav>
        <div className="H-acts"><a className="H-pill sm H-login" href="/login">Log in</a><a className={`H-btn sm${dark ? ' light' : ''}`} href={signup}>Create account</a>
          <details className="H-menu"><summary>Menu</summary><nav aria-label="Menu">{links}<a href="/login">Log in</a></nav></details>
        </div>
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
          <nav aria-label="Platform"><h3>Platform</h3>{MENU.map(([h, l]) => <a key={h} href={h}>{l}</a>)}</nav>
          <nav aria-label="Also for"><h3>Also for</h3><a href="/for/advisors">Advisors</a><a href="/for/students">Students</a></nav>
          <nav aria-label="Get started"><h3>Get started</h3><a href="/signup">Create account</a><BookButton>Book a call</BookButton><a href="/login">Log in</a><a href="/#faq">Questions</a></nav>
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
