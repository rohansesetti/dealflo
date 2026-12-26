import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookButton } from '@/components/BookButton';
import { HomeFooter, HomeHeader, RiskBar } from '@/components/Home';
import { GUIDES, guideBySlug, type Block } from '@/lib/guides';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return {};
  return {
    title: `${g.title} · Dealflo`, description: g.answer, alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: 'article', title: g.title, description: g.answer, modifiedTime: g.checked },
  };
}

const date = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

function Part({ b }: { b: Block }) {
  if ('h' in b) return <h2>{b.h}</h2>;
  if ('p' in b) return <p>{b.p}</p>;
  if ('list' in b) return <ul>{b.list.map((x) => <li key={x}>{x}</li>)}</ul>;
  if ('steps' in b) return <ol>{b.steps.map((x) => <li key={x}>{x}</li>)}</ol>;
  if ('example' in b) return <p className="H-eg"><b>Example</b>{b.example}</p>;
  return (
    <div className="H-tscroll" tabIndex={0} role="region" aria-label="Table">
      <table className="H-table">
        <thead><tr>{b.table.head.map((x, i) => (x ? <th key={i} scope="col">{x}</th> : <td key={i} />))}</tr></thead>
        <tbody>{b.table.rows.map((r) => <tr key={r[0]}>{r.map((x, i) => (i ? <td key={i}>{x}</td> : <th key={i} scope="row">{x}</th>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default async function GuidePage({ params }: Props) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const founder = g.topic === 'founders';
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader />
      <main className="H-w H-guide">
        <article>
          <a className="H-more" href="/guides">All guides</a>
          <h1 className="H-d3">{g.title}</h1>
          <p className="H-lede">{g.answer}</p>
          <p className="H-small">Checked on <time dateTime={g.checked}>{date(g.checked)}</time>.</p>
          <div className="prose">{g.body.map((b, i) => <Part key={i} b={b} />)}</div>
          <aside className="H-gcta">
            <p>{founder ? 'Raising money? Talk to us about your round.' : 'See what the relief could be worth to you.'}</p>
            <div className="H-row">{founder
              ? <BookButton role="founder" className="H-btn">Book a founder call</BookButton>
              : <a className="H-btn" href="/seis#calculator">Work out your relief</a>}</div>
          </aside>
          <section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul className="H-src">{g.sources.map(([t, u]) => <li key={u}><a href={u} rel="noopener">{t}</a></li>)}</ul></section>
          <p className="H-small">This is general information, not tax or investment advice. Tax rules can change, and what they mean for you depends on your circumstances. Speak to a qualified adviser before you act.</p>
        </article>
        <nav className="H-grel" aria-labelledby="rel-h"><h2 id="rel-h">Read next</h2><ul>{g.related.map((s) => { const r = guideBySlug(s); return r && <li key={s}><a href={`/guides/${s}`}>{r.title}</a></li>; })}</ul></nav>
      </main>
      <HomeFooter />
    </div>
  );
}
