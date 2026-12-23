import type { ReactNode } from 'react';
import { BookButton } from './BookButton';

export type RolePageProps = {
  title: string;
  lede: string;
  signup: string;
  gets: [string, string][];
  steps: [string, string][];
  faq: [string, string][];
  note?: ReactNode;
};

const Brand = () => (
  <a className="L-brand" href="/" style={{ textDecoration: 'none' }}>
    <span className="L-dia" style={{ background: '#C9A227' }} />
    <span className="L-h" style={{ fontSize: 20, fontWeight: 700, color: '#F8FAFC' }}>Dealflo</span>
  </a>
);

/** A smaller public page for one audience (students, advisors), in the homepage's style. */
export function RolePage({ title, lede, signup, gets, steps, faq, note }: RolePageProps) {
  return (
    <div className="L-root">
      <div className="M-stick">
        <header className="L-top">
          <Brand />
          <nav aria-label="Site" className="L-nav"><a href="/#everything">Everything on Dealflo</a><a href="/#who">Who it&apos;s for</a><a href="/#faq">FAQ</a></nav>
          <span style={{ display: 'flex', gap: 8 }}><a className="L-btn L-sm L-ghost" href="/login">Log in</a><BookButton className="L-btn L-sm L-light">Book a call</BookButton></span>
        </header>
      </div>
      <section className="M-rph">
        <div className="L-wrap">
          <h1 className="L-h">{title}</h1>
          <p>{lede}</p>
          <div className="L-ctas"><a className="L-btn L-gold" href={signup}>Create your account</a><BookButton className="L-btn L-outline">Book a 20-minute call</BookButton></div>
        </div>
      </section>
      <div className="M-body">
        <section className="L-wrap M-sec" aria-labelledby="gets">
          <div className="M-head2"><h2 className="M-h2" id="gets">What you get</h2></div>
          <div className="M-grid">{gets.map(([t, d]) => <article key={t} className="M-card"><h3>{t}</h3><p>{d}</p></article>)}</div>
        </section>
        <section className="L-wrap M-sec" aria-labelledby="steps">
          <div className="M-head2"><h2 className="M-h2" id="steps">How it works</h2></div>
          <ol className="M-rps">{steps.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
        </section>
        <section className="L-wrap M-sec" aria-labelledby="qs">
          <div className="M-faqw">
            <h2 className="M-h2" id="qs" style={{ textAlign: 'center' }}>Questions</h2>
            <div className="M-faq">{faq.map(([q, a]) => <details key={q} className="M-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
          </div>
        </section>
        {note && <div className="L-wrap"><p className="M-mapnote">{note}</p></div>}
      </div>
      <footer className="M-foot">
        <div className="L-wrap">
          <p className="M-risk"><strong>Capital at risk.</strong> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are illiquid. Dealflo does not give investment advice.</p>
          <span className="M-copy">© {new Date().getFullYear()} Dealflo · <a href="/" style={{ color: 'inherit' }}>dealflo.uk</a></span>
        </div>
      </footer>
    </div>
  );
}
