import type { Metadata } from 'next';
import { HomeFooter, HomeHeader, RiskBar } from '@/components/Home';
import { End } from '@/components/Site';
import { GUIDES, TOPICS } from '@/lib/guides';

export const metadata: Metadata = {
  title: 'SEIS, EIS and startup investing guides · Dealflo',
  description: 'Plain-English guides to SEIS, EIS and investing in private companies, for investors and founders. Tax figures checked against HMRC’s guidance.',
  alternates: { canonical: '/guides' },
};

export default function GuidesPage() {
  return (
    <div className="H">
      <RiskBar />
      <HomeHeader at="/guides" />
      <main className="H-w H-guides">
        <h1 className="H-d2">Private investing, explained.</h1>
        <p className="H-lede">SEIS, EIS, raising a round and backing a startup, in plain English. We check the tax figures against HMRC’s own guidance.</p>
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
      <End title="Read enough? Come inside." text="Create an account to see how it works for you, or talk it through with the team." signup="/signup" />
      <HomeFooter />
    </div>
  );
}
