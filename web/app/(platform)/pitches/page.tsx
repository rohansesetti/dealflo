import Link from 'next/link';
import CompanyLogo from '@/components/CompanyLogo';
import { Empty, PageHeader } from '@/components/ui';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { visibleTo } from '@/lib/domain';
import { SAMPLE_LOGOS } from '@/lib/logos';
import { onboarded, RISK_WARNING } from '@/lib/onboarding';
import { pitchViews } from '@/lib/pitches';

type P = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Pitches({ searchParams }: P) {
  const me = await requireUser(['investor', 'irm']);
  if (me.role === 'investor' && !onboarded(me)) return (<><PageHeader title="Pitches" /><div className="card col"><b>Finish getting set up to see pitches.</b><p className="note" style={{ margin: 0 }}>UK rules ask us to confirm your investor status before we show you investments.</p><Link className="btn g" href="/onboarding" style={{ alignSelf: 'flex-start' }}>Get set up</Link></div></>);
  const sp = await searchParams, f = sp.f === 'decks' || sp.f === 'videos' ? sp.f : '';
  const [deals, ndas] = await Promise.all([db().list('deals'), db().list('ndas', { userId: me.id })]);
  const signed = new Set(ndas.map((n) => n.dealId));
  const all = deals.filter((d) => ['live', 'closing'].includes(d.status) && visibleTo(d, me)).flatMap((d) => pitchViews(d, me.role === 'irm' || signed.has(d.id)).map((p) => ({ d, p })));
  const count = (k: string) => all.filter((x) => x.p.kind === k).length;
  const list = all.filter((x) => !f || `${x.p.kind}s` === f);
  return (
    <>
      <PageHeader title="Pitches" sub="Read the deck or hear it from the founder before you open the numbers." />
      <p className="note" style={{ margin: 0 }}><b>{RISK_WARNING}</b> <Link href="/risk">Take 2 mins to learn more</Link></p>
      <nav className="tabs" aria-label="Filter pitches">{([['', 'All', all.length], ['decks', 'Pitch decks', count('deck')], ['videos', 'Videos', count('video')]] as const).map(([k, l, n]) => <Link key={k} href={k ? `/pitches?f=${k}` : '/pitches'} aria-current={k === f ? 'page' : undefined}>{l}<span>{n}</span></Link>)}</nav>
      {list.length ? <div className="pgrid">{list.map(({ d, p }) => {
        const m = Object.hasOwn(SAMPLE_LOGOS, d.company) ? SAMPLE_LOGOS[d.company] : undefined;
        return (
          <article key={`${d.id}-${p.id}`} className="pcard">
            <div className={p.kind === 'deck' ? 'pcover deck' : 'pcover'} style={m && { background: m.bg }}><CompanyLogo name={d.company} large /><span className="ptag">{p.locked ? 'NDA needed' : p.kind === 'video' ? 'Video' : p.slides ? `${p.slides.length} slides` : 'Deck'}</span></div>
            <h3><Link className="stretch" href={`/deals/${d.id}?show=${p.id}#pitch`}>{d.company}: {p.title.toLowerCase()}</Link></h3>
            <p>{d.tagline}</p>
          </article>);
      })}</div> : <Empty>Nothing here yet. Decks and videos show as founders add them.</Empty>}
    </>
  );
}
