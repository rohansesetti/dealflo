import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { PITCH } from '@/lib/partners';
import { PublicFooter, PublicHeader } from '@/components/PublicFrame';

type P = { params: Promise<{ slug: string }> };
async function firmFor(slug: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  return (await db().list('users', { role: 'partner' })).find((u) => u.partnerSlug === slug && !u.suspended) ?? null;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await firmFor((await params).slug);
  return { title: f ? `${f.org || f.name} and Dealflo` : 'Dealflo', robots: { index: false } };
}

/** A partner firm's own page. It describes the service, never a particular deal. */
export default async function PartnerPage({ params }: P) {
  const { slug } = await params;
  const f = await firmFor(slug);
  if (!f) notFound();
  const firm = f.org || f.name, pitch = PITCH[f.partnerType ?? 'Other'];
  const founderSide = f.partnerType === 'R&D and grants' || f.partnerType === 'Law firm';
  return (
    <div className="H">
      <PublicHeader />
      <main>
        <section className="H-aud">
          <div className="H-w">
            <p className="H-small" style={{ margin: '0 0 18px', fontSize: 15 }}>{firm} <span aria-hidden="true">+</span> Dealflo</p>
            <h1 className="H-d1" style={{ maxWidth: '16ch' }}>{pitch.headline}</h1>
            <p className="H-lede">{pitch.lede}</p>
            <div className="H-row">
              <a className="H-btn" href={`/signup?partner=${f.partnerSlug}&role=${founderSide ? 'founder' : 'investor'}`}>{founderSide ? 'Start as a founder' : 'Create an investor account'}</a>
              <a className="H-more" href={`/signup?partner=${f.partnerSlug}&role=${founderSide ? 'investor' : 'founder'}`}>{founderSide ? 'I’m an investor' : 'I’m a founder raising'}</a>
            </div>
            <ul className="H-gets">{pitch.points.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
            <p className="H-small" style={{ marginTop: 28, maxWidth: 760 }}>When you join through this page, {firm} is told and you choose whether they can see your Dealflo investments. {firm} may be paid for introducing you; ask them for details. Investing in early-stage companies is high risk: you could lose all the money you invest. <a href="/risk">Read the risk summary</a>.</p>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
