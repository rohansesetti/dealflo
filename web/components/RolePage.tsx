import type { ReactNode } from 'react';
import { BookButton } from './BookButton';
import { PublicFooter, PublicHeader } from './PublicFrame';

export type RolePageProps = {
  title: string;
  lede: string;
  signup: string;
  gets: [string, string][];
  steps: [string, string][];
  faq: [string, string][];
  note?: ReactNode;
};

/** A smaller public page for one audience (students, advisors), in the homepage's style. */
export function RolePage({ title, lede, signup, gets, steps, faq, note }: RolePageProps) {
  return (
    <div className="H">
      <PublicHeader />
      <main>
        <section className="H-aud">
          <div className="H-w">
            <h1 className="H-d1" style={{ maxWidth: '14ch' }}>{title}</h1>
            <p className="H-lede">{lede}</p>
            <div className="H-row"><a className="H-btn" href={signup}>Create your account</a><BookButton className="H-more" >Or book a 20-minute call</BookButton></div>
            <ul className="H-gets">{gets.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          </div>
        </section>
        <section className="H-how" aria-labelledby="steps-h">
          <div className="H-w">
            <h2 className="H-d3" id="steps-h">How it works</h2>
            <ol className="H-steps" style={{ gridTemplateColumns: `repeat(${steps.length},1fr)` }}>{steps.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
          </div>
        </section>
        <section className="H-faq" aria-labelledby="qs-h">
          <div className="H-w">
            <h2 className="H-d3" id="qs-h">Questions</h2>
            <div>{faq.map(([q, a]) => <details key={q} className="H-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}{note && <p className="H-small" style={{ marginTop: 20 }}>{note}</p>}</div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
