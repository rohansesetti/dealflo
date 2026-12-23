import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db, MEMO_SECTIONS, type Deal } from '@/lib/db';
import { equityPct, visibleTo } from '@/lib/domain';
import { fmtDay, money, pct } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Card, Chip, Flash, Hidden, PageHeader } from '@/components/ui';
import { saveMemo, signMemo } from '../../actions';
import { onboarded } from '@/lib/onboarding';

/** A first draft built from the deal's own fields, so the analyst starts from something. */
function draft(d: Deal): Record<string, string> {
  return {
    Summary: [d.tagline, d.teaser].filter(Boolean).join('\n\n'),
    'Problem and market': '',
    Product: '',
    Traction: d.highlights.map((h) => `• ${h}`).join('\n'),
    Team: d.contactName ? `Founder: ${d.contactName}` : '',
    'Round terms': `Raising ${money(d.round)}${d.valuation ? ` at a ${money(d.valuation)} valuation (${pct(equityPct(d))} of the company)` : ''}. ${d.instrument}. Minimum ticket ${money(d.minTicket)}${d.minClose ? `, minimum close ${money(d.minClose)}` : ''}${d.closes ? `, closes ${fmtDay(d.closes)}` : ''}. Tax relief: ${d.relief}.`,
    Risks: d.risks.map((r) => `• ${r}`).join('\n'),
    Recommendation: '',
  };
}

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function MemoPage({ params, searchParams }: P) {
  const me = await requireUser(['investor', 'founder', 'irm']);
  const { id } = await params, sp = await searchParams;
  const d = /^[A-Za-z0-9_-]{1,120}$/.test(id) ? await db().get('deals', id) : null;
  if (!d || !visibleTo(d, me)) notFound();
  const owner = me.role === 'irm' || d.founderId === me.id;
  if (me.role === 'founder' && !owner) notFound();
  const [memo, nda, users] = await Promise.all([db().get('memos', d.id), db().get('ndas', `${d.id}_${me.id}`), usersById()]);
  if (!owner && (!nda || !memo?.signedAt || !onboarded(me))) return (<><PageHeader title={`${d.company}: investment memo`} /><div className="card col"><b>{!nda ? 'Sign the NDA on the deal page to read the memo.' : 'The memo is not signed off yet.'}</b><Link className="btn sm o" href={`/deals/${d.id}`} style={{ alignSelf: 'flex-start' }}>Back to the deal</Link></div></>);
  const sections = memo?.sections ?? draft(d);
  const editable = me.role === 'irm' || (d.founderId === me.id && !memo?.signedAt);
  const here = `/memo/${d.id}`;
  return (
    <>
      <nav className="note no-print"><Link href={`/deals/${d.id}`}>{d.company}</Link> / Investment memo</nav>
      <PageHeader title={`${d.company}: investment memo`} sub={d.tagline}>
        {memo?.signedAt ? <Chip tone="ok">Signed off by {users.get(memo.analystId ?? '')?.name ?? 'the team'} · {fmtDay(memo.signedAt)}</Chip> : <Chip>{memo ? 'Draft' : 'Not started: first draft from the deal'}</Chip>}
      </PageHeader>
      <Flash sp={sp} />
      <Card className="memo">
        {MEMO_SECTIONS.map((k) => <section key={k}><h2>{k}</h2><p>{sections[k]?.trim() || <span className="note">Not written yet.</span>}</p></section>)}
        <p className="note">Prepared by Dealflo for investors who have signed the NDA. Not investment advice. Capital at risk. To keep a copy, use your browser&apos;s Print and choose Save as PDF.</p>
      </Card>
      {editable && <Card title={memo?.signedAt ? 'Edit (changes need signing off again)' : 'Edit the memo'} className="no-print">
        <form action={saveMemo} className="col" style={{ gap: 10 }}><Back to={here} /><Hidden name="dealId" value={d.id} />
          {MEMO_SECTIONS.map((k) => <label key={k} className="f">{k}<textarea name={`m_${k}`} rows={k === 'Summary' || k === 'Risks' ? 6 : 4} maxLength={6000} defaultValue={sections[k] ?? ''} /></label>)}
          <span className="row"><button className="btn g">Save memo</button></span></form>
        {me.role === 'irm' && memo && !memo.signedAt && <form action={signMemo} style={{ marginTop: 10 }}><Back to={here} /><Hidden name="dealId" value={d.id} /><button className="btn o">Sign off as analyst</button></form>}
      </Card>}
    </>
  );
}
