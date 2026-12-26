import type { Metadata } from 'next';
import { HomeFooter, HomeHeader, RiskBar } from '@/components/Home';
import { GUIDES, TOPICS } from '@/lib/guides';

export const metadata: Metadata = {
  title: 'SEIS and EIS guides · Dealflo',
  description: 'Short, plain-English guides to SEIS and EIS for investors and founders, checked against HMRC’s own guidance.',
  alternates: { canonical: '/guides' },
};

export default function GuidesPage() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader />
      <main className="H-w H-guides">
        <h1 className="H-d2">SEIS and EIS, explained.</h1>
        <p className="H-lede">Short answers to the questions investors and founders ask most, checked against HMRC’s own guidance.</p>
        {TOPICS.map((t) => (
          <section key={t.id} aria-labelledby={`t-${t.id}`}>
            <div className="H-gtopic"><h2 id={`t-${t.id}`}>{t.name}</h2><p>{t.line}</p></div>
            <ul>
              {GUIDES.filter((g) => g.topic === t.id).map((g) => (
                <li key={g.slug}><a href={`/guides/${g.slug}`}><b>{g.title}</b><span>{g.answer}</span></a></li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <HomeFooter />
    </div>
  );
}
