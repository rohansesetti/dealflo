import type { Metadata } from 'next';
import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { PublicFooter, PublicHeader, RiskBar } from '@/components/PublicFrame';
import { Join } from '@/components/Site';
import { offerFor } from '@/lib/tools';
import { homeOf } from '@/lib/guides/places';
import { GUIDES, anchor, guideBySlug, type Block, type Guide } from '@/lib/guides';

type Props = { params: Promise<{ slug: string }> };

// Don't set dynamicParams = false: any member action clears the page cache, and these pages would then 404 instead of rebuilding.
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

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk').replace(/\/$/, '');

/** Article and breadcrumb data for search engines. It repeats what the page shows. */
function structured(g: Guide): string {
  const url = `${SITE}/guides/${g.slug}`;
  const org = { '@type': 'Organization', name: 'Dealflo', url: SITE };
  return JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.answer, dateModified: g.checked, mainEntityOfPage: url, inLanguage: 'en-GB', author: org, publisher: org },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Learn', item: `${SITE}/learn` }, { '@type': 'ListItem', position: 2, name: g.title, item: url }] },
  ]).replace(/</g, '\\u003c');
}

function Part({ b }: { b: Block }) {
  if ('h' in b) return <h2 id={anchor(b.h)}>{b.h}</h2>;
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
  const home = homeOf(g.slug), seis = home.href === '/seis';
  const offer = offerFor(g.slug);
  const heads = g.body.flatMap((b) => ('h' in b ? [b.h] : []));
  // The free tool goes before the heading nearest the middle, where the reader has the basics.
  const spots = g.body.flatMap((b, i) => ('h' in b && i > 0 ? [i] : []));
  const at = spots[Math.floor(spots.length / 2)] ?? -1;
  return (
    <div className="H">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(g) }} />
      <RiskBar />
      <PublicHeader at={home.href} signup={home.signup} />
      <main className="H-w H-guide">
        <article>
          <nav className="H-crumb" aria-label="Breadcrumb"><a href="/learn">Learn</a><span aria-hidden="true">/</span><a href={home.href}>{home.name}</a></nav>
          <h1 className="H-d3">{g.title}</h1>
          <p className="H-lede">{g.answer}</p>
          <p className="H-small">Checked on <time dateTime={g.checked}>{date(g.checked)}</time>.</p>
          <nav className="H-toc" aria-labelledby="toc-h"><h2 id="toc-h">In this guide</h2><ul>{heads.map((h) => <li key={h}><a href={`#${anchor(h)}`}>{h}</a></li>)}<li><a href="#questions">Common questions</a></li></ul></nav>
          <div className="prose">{g.body.map((b, i) => <Fragment key={i}>{i === at && <a className="H-offer" href={offer.href}><small>Free {offer.kind.toLowerCase()}</small><b>{offer.offer}</b><span>{offer.line}</span></a>}<Part b={b} /></Fragment>)}<h2 id="questions">Common questions</h2>{g.faq.map(([k, a]) => <div key={k}><h3>{k}</h3><p>{a}</p></div>)}</div>
          <aside className="H-gcta">
            <p>{home.cta}</p>
            <Join signup={home.signup} />
            <p className="H-small">{seis ? <>Or <a href="/seis#calculator">work out your relief</a> first.</> : <>Or see <a href={home.href}>how it works for {home.name.toLowerCase()}</a>.</>}</p>
          </aside>
          <section aria-labelledby="src-h"><h2 id="src-h">Sources</h2><ul className="H-src">{g.sources.map(([t, u]) => <li key={u}><a href={u} rel="noopener">{t}</a></li>)}</ul></section>
          <p className="H-small">This is general information, not tax or investment advice. Tax rules can change, and what they mean for you depends on your circumstances. Speak to a qualified adviser before you act.</p>
        </article>
        <nav className="H-grel" aria-labelledby="rel-h"><h2 id="rel-h">Read next</h2><ul>{g.related.map((s) => { const r = guideBySlug(s); return r && <li key={s}><a href={`/guides/${s}`}>{r.title}</a></li>; })}</ul></nav>
      </main>
      <PublicFooter />
    </div>
  );
}
