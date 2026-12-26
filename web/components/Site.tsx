// Sections shared by the public pages: Investors, Founders, Partners, SEIS and EIS, and the homepage.
import type { ReactNode } from 'react';
import type { Role } from '@/lib/validation';
import { guideBySlug } from '@/lib/guides';
import { PAGES, PLACES, type Page } from '@/lib/guides/places';
import { BookButton } from './BookButton';
import { PublicFooter, PublicHeader, RiskBar } from './PublicFrame';

/** The two ways into Dealflo, in the same order everywhere: an account first, or a call. */
export function Join({ signup, role, light, label = 'Create your account' }: { signup: string; role?: Role; light?: boolean; label?: string }) {
  return <div className="H-row"><a className={`H-btn${light ? ' light' : ''}`} href={signup}>{label}</a><BookButton role={role} className="H-more">{light ? 'Book a call with the team' : 'Or book a 20-minute call'}</BookButton></div>;
}

export function Faq({ items, id = 'faq' }: { items: [string, string][]; id?: string }) {
  return (
    <section id={id} className="H-faq" aria-labelledby={`${id}-h`}>
      <div className="H-w">
        <h2 className="H-d3" id={`${id}-h`}>Questions</h2>
        <div>{items.map(([q, a]) => <details key={q} className="H-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
      </div>
    </section>
  );
}

export function End({ title, text, signup, role, label }: { title: string; text: string; signup: string; role?: Role; label?: string }) {
  return (
    <section className="H-end" aria-labelledby="end-h">
      <div className="H-w">
        <h2 className="H-d1" id="end-h">{title}</h2>
        <div><p className="H-lede" style={{ marginBottom: 28 }}>{text}</p><Join signup={signup} role={role} label={label} light /></div>
      </div>
    </section>
  );
}

export function GuideLinks({ slugs }: { slugs: string[] }) {
  return <ul className="H-links">{slugs.map((s) => { const g = guideBySlug(s); return g && <li key={s}><a href={`/guides/${s}`}><b>{g.title}</b><span>{g.answer}</span></a></li>; })}</ul>;
}

/** The guides that live on a page, grouped by the question they answer. */
export function Reading({ page, title }: { page: Page; title: string }) {
  return (
    <section id="guides" className="H-sec H-reading" aria-labelledby="read-h">
      <div className="H-w">
        <div className="H-rhead"><h2 className="H-d2" id="read-h">{title}</h2><a className="H-more" href="/learn">All guides and tools</a></div>
        {PLACES[page].map((g) => <div key={g.title} className="H-rgroup"><div className="H-gtopic"><h3>{g.title}</h3><p>{g.line}</p></div><GuideLinks slugs={g.slugs} /></div>)}
      </div>
    </section>
  );
}

export type AudienceProps = {
  page: Exclude<Page, 'seis'>;
  role: Role;
  title: string;
  lede: string;
  /** The product picture under the opening, and its caption. */
  shot: ReactNode;
  caption: string;
  /** Puts a small picture beside the opening instead of under it. */
  beside?: boolean;
  steps: [string, string][];
  toolsTitle: string;
  tools: [string, string][];
  extra?: ReactNode;
  readingTitle: string;
  faq: [string, string][];
  end: { title: string; text: string };
  signupLabel?: string;
};

/** One full page for one audience. Every section ends at an account or a call. */
export function AudiencePage(p: AudienceProps) {
  const { signup, href } = PAGES[p.page];
  return (
    <div className="H">
      <RiskBar />
      <PublicHeader at={href} signup={signup} />
      <main>
        <section className="H-aud">
          <div className={`H-w${p.beside ? ' H-aside' : ''}`}>
            <div>
              <h1 className="H-d1" style={{ maxWidth: '13ch' }}>{p.title}</h1>
              <p className="H-lede">{p.lede}</p>
              <Join signup={signup} role={p.role} label={p.signupLabel} />
            </div>
            <figure className="H-show">{p.shot}<figcaption className="H-cap">{p.caption}</figcaption></figure>
          </div>
        </section>
        <section className="H-how" aria-labelledby="how-h">
          <div className="H-w">
            <h2 className="H-d3" id="how-h">How it works</h2>
            <ol className={`H-steps n${p.steps.length}`}>{p.steps.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
            <a className="H-btn" href={signup}>{p.signupLabel ?? 'Create your account'}</a>
          </div>
        </section>
        <section className="H-sec" aria-labelledby="tools-h">
          <div className="H-w">
            <h2 className="H-d2" id="tools-h">{p.toolsTitle}</h2>
            <ul className="H-gets">{p.tools.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          </div>
        </section>
        {p.extra}
        <Reading page={p.page} title={p.readingTitle} />
        <Faq items={p.faq} />
        <End title={p.end.title} text={p.end.text} signup={signup} role={p.role} label={p.signupLabel} />
      </main>
      <PublicFooter />
    </div>
  );
}
