import type { Metadata } from 'next';
import { PublicFooter, PublicHeader, RiskBar } from '@/components/PublicFrame';
import { LearnList } from '@/components/LearnList';
import { End, GuideLinks } from '@/components/Site';
import { GUIDES, TOPICS } from '@/lib/guides';
import { TOOLS } from '@/lib/tools';

export const metadata: Metadata = {
  title: 'Learn about investing and raising · Dealflo',
  description: 'Free calculators, checklists and plain-English guides to SEIS, EIS, investing in private companies and raising a round.',
  alternates: { canonical: '/learn' },
};

export default function LearnPage() {
  return (
    <div className="H">
      <RiskBar />
      <PublicHeader at="/learn" />
      <main className="H-w L-hub">
        <h1 className="H-d2">Private investing, explained.</h1>
        <p className="H-lede">Free calculators, checklists and guides. No account needed.</p>
        <nav className="L-jump" aria-label="On this page"><a href="#start">Start here</a><a href="#tools">Tools</a>{TOPICS.map((t) => <a key={t.id} href={`#${t.id}`}>{t.name}</a>)}</nav>
        <section id="start" className="L-start" aria-labelledby="start-h"><h2 className="H-d3" id="start-h">New to this? Start here.</h2><GuideLinks slugs={['checks-before-you-invest', 'seis-vs-eis', 'first-funding-round']} /></section>
        <section id="tools" className="L-tools" aria-labelledby="tools-h">
          <h2 className="H-d3" id="tools-h">Free tools</h2>
          <ul>{TOOLS.map((t) => <li key={t.id}><a href={t.href}><small>{t.kind}</small><b>{t.title}</b><span>{t.line}</span></a></li>)}</ul>
        </section>
        <h2 className="H-d3" id="guides">Guides</h2>
        <LearnList groups={TOPICS.map((t) => ({ ...t, guides: GUIDES.filter((g) => g.topic === t.id).map(({ slug, title, answer }) => ({ slug, title, answer })) }))} />
      </main>
      <End title="Read enough? Come inside." text="Create an account to see how it works for you, or talk it through with the team." signup="/signup" />
      <PublicFooter />
    </div>
  );
}
