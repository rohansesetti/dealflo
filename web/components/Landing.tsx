import { login } from '@/app/(auth)/actions';
import { RiskBar } from './PublicFrame';
import { Partner } from './Partner';

// The homepage: what Dealflo is in one line, and the way in. One screen, nothing to scroll through.
// The full story is at /how-it-works. A wrong password lands on /login, which shows the message.

const LINKS: [string, string][] = [['/how-it-works', 'How it works'], ['/for/investors', 'Investors'], ['/for/founders', 'Founders'], ['/for/partners', 'Partners'], ['/for/advisors', 'Advisers'], ['/seis', 'SEIS and EIS'], ['/learn', 'Learn']];
const LEGAL: [string, string][] = [['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/cookies', 'Cookies'], ['/complaints', 'Complaints'], ['/risk', 'Risk summary']];

export function Landing() {
  const list = (l: [string, string][]) => l.map(([h, t]) => <a key={h} href={h}>{t}</a>);
  return (
    <div className="H L">
      <RiskBar />
      <main className="H-w L-main">
        <section className="L-copy" aria-labelledby="hero-h">
          <p className="H-brand"><i aria-hidden="true" />Dealflo</p>
          <h1 className="H-d1" id="hero-h">Where private deals get done.</h1>
          <p className="H-lede">The platform where founders and investors connect, close their rounds and trade shares on the secondary market, all in one private network.</p>
          <p className="H-with">In partnership with <Partner onNavy /></p>
        </section>
        <section className="L-card" aria-label="Log in or create an account">
          <form action={login}>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="H-btn">Log in</button>
          </form>
          <a className="L-forgot" href="/forgot">Forgot your password?</a>
          <div className="L-new"><a className="H-btn L-join" href="/signup">Create an account</a></div>
        </section>
      </main>
      <footer className="H-w L-foot">
        <nav aria-label="Pages">{list(LINKS)}</nav>
        <p><b>Capital at risk.</b> You could lose all the money you invest. Shares in private companies are hard to sell, and there may be no buyer on the secondary market. Dealflo does not give investment, tax or legal advice.</p>
        <nav aria-label="Legal">{list(LEGAL)}<span>© {new Date().getFullYear()} Dealflo</span></nav>
      </footer>
    </div>
  );
}
