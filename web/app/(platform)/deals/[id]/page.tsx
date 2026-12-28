import CompanyLogo from '@/components/CompanyLogo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db, nowIso, DOC_FOLDERS } from '@/lib/db';
import { dealStats, equityPct, isOpen, readyScore, READY_PASS, reliefRate, canOpenDeal } from '@/lib/domain';
import { embedUrl } from '@/lib/modules';
import { ago, daysTo, fmtDay, gbp, money, pct } from '@/lib/format';
import { MeterKey, RoundMeter } from '@/components/RoundMeter';
import { STATUS_LABEL, statusTone } from '@/components/DealCard';
import { Back, Card, Chip, Flash, Hidden, PageHeader } from '@/components/ui';
import { Contents } from '@/components/Contents';
import { askQuestion, commit, signNda, toggleSave, withdrawCommit } from '../../actions';
import { onboarded, RISK_WARNING } from '@/lib/onboarding';
import { accountsSeries } from '@/lib/facts';
import { FundsBar, KeyNumbers, MarketRings, Milestones, ReadyBars, ReliefIllustration, RevenueColumns, TeamGrid } from '@/components/Infographics';
import type { DealFacts } from '@/lib/db';

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function DealPage({ params, searchParams }: P) {
  const me = await requireUser();
  const { id } = await params, sp = await searchParams;
  const d = /^[A-Za-z0-9_-]{1,120}$/.test(id) ? await db().get('deals', id) : null;
  if (!d || !canOpenDeal(d, me)) notFound();
  if (me.role === 'investor' && !onboarded(me)) return (<><PageHeader title={d.company} /><div className="card col"><b>Finish getting set up to see deals.</b><p className="note" style={{ margin: 0 }}>UK rules ask us to confirm your investor status, check your identity, make sure you understand the risks and give you 24 hours to think before we show you investments.</p><Link className="btn g" href="/onboarding" style={{ alignSelf: 'flex-start' }}>Get set up</Link></div></>);
  const here = `/deals/${d.id}`;
  const owner = me.role === 'irm' || d.founderId === me.id;
  const [commits, docs, questions, updates, nda, saved, memo] = await Promise.all([
    db().list('commits', { dealId: d.id }), db().list('docs', { dealId: d.id }), db().list('questions', { dealId: d.id }), db().list('updates', { dealId: d.id }),
    db().get('ndas', `${d.id}_${me.id}`), db().get('saved', `${me.id}_${d.id}`), db().get('memos', d.id),
  ]);
  if (!owner) { // log the visit
    const key = `${d.id}_${me.id}`, v = await db().get('views', key), at = nowIso();
    await db().put('views', { id: key, dealId: d.id, userId: me.id, count: (v?.count ?? 0) + 1, first: v?.first ?? at, last: at, docs: v?.docs ?? [] });
  }
  const st = dealStats(d, commits);
  const synds = (await db().list('syndicates')).filter((x) => x.status === 'Approved' && d.id in x.picks);
  const mine = commits.find((c) => c.userId === me.id);
  const open = owner || !!nda;
  const seen = new Set((await db().get('views', `${d.id}_${me.id}`))?.docs ?? []);
  const f = d.facts;
  // Monthly figures from the founder's own books (Xero, QuickBooks or typed in), if they chose to share them. NDA first.
  const books = f?.useAccounts ? accountsSeries(await db().list('records', { userId: d.founderId })) : null;
  const founder = books ? await db().get('users', d.founderId) : null;
  const deckSeries = f?.revenue.length ? f.revenue : [];
  // Investors only see sections that have something in them. Order matches the page.
  const contents = ([['terms', 'Deal terms', true], ['brief-h', 'In 60 seconds', !!f?.brief], ['pitch', 'Pitch video', !!(d.video && embedUrl(d.video))], ['overview', 'Overview', true], ['highlights', 'Highlights', d.highlights.length > 0], ['risks', 'Risks', d.risks.length > 0],
    ['traction', 'Traction and financials', deckSeries.length > 1 || (books?.months.length ?? 0) > 1], ['funds', 'Use of funds', !!f?.useOfFunds.length], ['market', 'Market', !!f?.market], ['milestones', 'Milestones', !!f?.milestones.length], ['team', 'People and team', !!f?.team.length],
    ['views', 'Investor views', synds.length > 0], ['score', 'Dealflo score', !!d.readiness && Object.keys(d.readiness).length > 0], ['relief', 'Tax relief', d.relief !== 'None'], ['memo', 'Investment memo', !!memo], ['room', 'Data room', true], ['updates', 'Team updates', open && updates.length > 0], ['questions', 'Questions', open]] as [string, string, boolean][]).filter((x) => x[2]).map(([h, l]) => [h, l] as [string, string]);
  const leads = new Map((await Promise.all(synds.map((x) => db().get('users', x.leadId)))).filter((u) => !!u).map((u) => [u!.id, u!.name]));
  return (
    <div className="dealpage">
      <Contents items={contents} />
      <div className="dealbody">
      <nav className="note"><Link href={me.role === 'investor' ? '/deals' : '/my-deals'}>{me.role === 'investor' ? 'Marketplace' : 'Deals'}</Link> / {d.company}</nav>
      <header className="dhead">
        <CompanyLogo name={d.company} large />
        <div className="grow"><h1>{d.company}</h1><p>{d.tagline}</p>
          <div className="row"><Chip tone={statusTone(d.status)}>{STATUS_LABEL[d.status]}</Chip><Chip tone="blue">{d.sector}</Chip><Chip>{d.stage}</Chip>{d.relief !== 'None' && <Chip tone="gold">{d.relief}</Chip>}{d.relief !== 'None' && d.aa && <Chip tone={d.aa === 'Approved' ? 'ok' : ''}>Advance assurance: {d.aa}</Chip>}{readyScore(d) !== null && <Chip tone={readyScore(d)! >= READY_PASS ? 'gold' : ''}>{readyScore(d)! >= READY_PASS ? '◆ Investor Ready™ ' : 'Readiness '}{readyScore(d)}/40</Chip>}{d.private && <Chip tone="ink">Invite only</Chip>}</div>
        </div>
        <div className="row">
        {me.role === 'investor' && <form action={toggleSave}><Back to={here} /><Hidden name="dealId" value={d.id} /><button className="btn sm o">{saved ? '★ Saved' : '☆ Save'}</button></form>}
        {owner && <Link className="btn sm o" href={`/my-deals/${d.id}`}>Manage deal</Link>}
        </div>
      </header>
      <Flash sp={sp} />
      <p className="note" style={{ margin: 0 }}><b>{RISK_WARNING}</b> <Link href="/risk">Take 2 mins to learn more</Link></p>
      {f?.metrics.length ? <KeyNumbers metrics={f.metrics} /> : null}
      <dl className="terms" id="terms">
        <div><dt>Raising</dt><dd>{money(d.round)}</dd></div>
        <div><dt>Valuation</dt><dd>{d.valuation ? money(d.valuation) : '—'}<small>pre-money</small></dd></div>
        <div><dt>Equity offered</dt><dd>{d.valuation ? pct(equityPct(d)) : '—'}</dd></div>
        <div><dt>Minimum ticket</dt><dd>{d.minTicket ? money(d.minTicket) : '—'}</dd></div>
        <div><dt>Round closes</dt><dd>{d.closes ? fmtDay(d.closes) : '—'}{d.closes && (daysTo(d.closes) ?? -1) >= 0 && <small>{daysTo(d.closes)} days left</small>}</dd></div>
      </dl>
      <div className="split">
        <div className="col">
          {f?.brief && <section className="card col brief" aria-labelledby="brief-h">
            <h2 className="s" id="brief-h">The deal in 60 seconds</h2>
            <p className="brief-lead">{f.brief.summary}</p>
            {(f.brief.problem || f.brief.solution || f.brief.whyNow || f.brief.model) && <dl className="brief-grid">{([['The problem', f.brief.problem], ['What they do', f.brief.solution], ['Why now', f.brief.whyNow], ['How they make money', f.brief.model]] as const).filter((x) => x[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            <p className="src">{f.brief.ai ? 'Written with AI from the company’s pitch deck and reviewed by the founder.' : 'Written by the company.'}{f.checkedAt ? <Chip tone="ok">Checked by Dealflo {fmtDay(f.checkedAt)}</Chip> : <Chip>Not yet checked by Dealflo</Chip>}</p>
          </section>}
          {d.video && embedUrl(d.video) && <Card title="Founder pitch" id="pitch"><div className="video"><iframe src={embedUrl(d.video)} title={`${d.company} pitch video`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div></Card>}
          <Card title="Overview" id="overview">
            <div className="prose">{d.teaser.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
            {(d.contactName || d.website) && <p className="note" style={{ margin: 0 }}>{d.contactName}{d.website && <> · <a href={d.website} target="_blank" rel="noopener noreferrer">{d.website.replace(/^https:\/\//, '').replace(/\/$/, '')}</a></>}</p>}
          </Card>
          {d.highlights.length > 0 && <Card title="Why investors are looking" id="highlights"><ul className="hl">{d.highlights.map((h) => <li key={h}>{h}</li>)}</ul></Card>}
          {d.risks.length > 0 && <Card title="Risks to weigh up" id="risks"><ul className="hl risks">{d.risks.map((h) => <li key={h}>{h}</li>)}</ul></Card>}
          {(deckSeries.length > 1 || (books?.months.length ?? 0) > 1) && <Card title="Traction" id="traction">
            {deckSeries.length > 1 && <><p className="rev-h">{f!.revenueKind}{deckSeries.some((x) => /^\d{4}$/.test(x.period)) ? ' by year' : ''}, from the pitch deck</p><RevenueColumns series={deckSeries} label={f!.revenueKind} /><Source f={f!} /></>}
            {books && books.months.length > 1 && (open
              ? <><p className="rev-h">Monthly revenue and costs, from their books</p><RevenueColumns series={books.months} label="Monthly revenue" /><p className="src">{books.synced ? `Monthly revenue and costs from ${d.company}’s accounting software` : `Monthly revenue and costs entered by ${d.company}`}{founder?.ledger?.syncedAt ? `, updated ${fmtDay(founder.ledger.syncedAt)}` : ''}.{books.synced && <Chip tone="ok">From their books</Chip>}</p>
                {(() => { const last = books.months.at(-1)!, burn = last.costs - last.amount, cash = founder?.ledger?.cash; return burn > 0 && cash ? <p className="note" style={{ margin: 0 }}>Spending about <b>{gbp(burn)}</b> a month more than it earns, with <b>{gbp(cash)}</b> in the bank: roughly <b>{Math.max(0, Math.floor(cash / burn))} months</b> of runway before this round.</p> : null; })()}</>
              : <p className="note" style={{ margin: 0 }}>{d.company} shares monthly figures from its accounts. Sign the NDA to see them.</p>)}
          </Card>}
          {f?.useOfFunds.length ? <Card title="What the money is for" id="funds"><FundsBar funds={f.useOfFunds} round={d.round} /><Source f={f} /></Card> : null}
          {f?.market && <Card title="Market" id="market"><MarketRings market={f.market} /><Source f={f} /></Card>}
          {f?.milestones.length ? <Card title="Milestones" id="milestones"><Milestones items={f.milestones} /><Source f={f} /></Card> : null}
          {f?.team.length ? <Card title="Team" id="team"><TeamGrid team={f.team} /></Card> : null}
          {synds.length > 0 && <Card title="What investors leading this deal say" id="views">{synds.map((x) => <figure key={x.id} className="view"><blockquote>{x.picks[d.id]}</blockquote><figcaption>{leads.get(x.leadId) ?? 'Syndicate lead'}, <Link href={`/syndicates/${x.id}`}>{x.name}</Link></figcaption></figure>)}<p className="src">Their own view. Syndicate leads may earn carry on this deal, so weigh it up yourself.</p></Card>}
          {d.readiness && Object.keys(d.readiness).length > 0 && <Card title="How Dealflo scored it" id="score" aside={readyScore(d) !== null ? <Chip tone={readyScore(d)! >= READY_PASS ? 'gold' : ''}>{readyScore(d)}/40</Chip> : undefined}><ReadyBars scores={d.readiness} /><p className="src">Our analysts score every company on eight areas before it’s listed. It’s our view, not a recommendation.</p></Card>}
          {d.relief !== 'None' && <Card title="Tax relief, illustrated" id="relief" aside={me.role === 'investor' ? <Link className="btn xs o" href={`/calc/returns?deal=${d.id}`}>Model your own numbers</Link> : undefined}><ReliefIllustration relief={d.relief} amount={Math.max(10000, d.minTicket || 0)} /></Card>}
          {memo && (open ? <Card title="Investment memo" id="memo" aside={memo.signedAt ? <Chip tone="ok">Signed off {fmtDay(memo.signedAt)}</Chip> : <Chip>Draft</Chip>}><p className="note" style={{ margin: 0 }}>{(memo.sections.Summary ?? '').slice(0, 240)}{(memo.sections.Summary ?? '').length > 240 ? '…' : ''}</p><Link className="btn sm o" href={`/memo/${d.id}`} style={{ alignSelf: 'flex-start' }}>Read the memo</Link></Card>
            : <Card title="Investment memo" id="memo"><p className="note" style={{ margin: 0 }}>Sign the NDA to read the analyst memo.</p></Card>)}
          {!open ? (
            <Card title="Data room" id="room">
              <p style={{ margin: 0 }}>Sign the NDA to open the data room, ask the founder questions and commit.</p>
              <form action={signNda}><Back to={here} /><Hidden name="dealId" value={d.id} /><button className="btn g">Sign the NDA</button></form>
              <p className="note" style={{ margin: 0 }}>Signing is recorded against your account. Everything in the room is confidential.</p>
            </Card>
          ) : (
            <>
              <Card title={`Data room · ${docs.length}`} id="room">
                {docs.length ? DOC_FOLDERS.map((f) => { const l = docs.filter((x) => x.folder === f); return l.length ? <div key={f} className="col" style={{ gap: 6 }}><span className="k">{f}</span>{l.map((x) => <div key={x.id} className="row between"><a href={`/api/docs/${x.id}`} target="_blank" rel="noopener">{x.name}</a>{!owner && <span className="note">{seen.has(x.id) ? 'Opened' : 'Not opened'}</span>}</div>)}</div> : null; }) : <p className="note" style={{ margin: 0 }}>No documents yet.</p>}
              </Card>
              {updates.length > 0 && <Card title="Updates from the founder" id="updates">{updates.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((u) => <div key={u.id} className="col" style={{ gap: 4 }}><b>{u.title}</b><span style={{ whiteSpace: 'pre-wrap' }}>{u.body}</span><span className="note">{ago(u.createdAt)}</span></div>)}</Card>}
              <Card title="Questions" id="questions">
                {questions.filter((q) => q.answer || q.userId === me.id || owner).map((q) => <div key={q.id} className="col" style={{ gap: 4 }}><b>{q.text}</b>{q.answer ? <span style={{ paddingLeft: 12, borderLeft: '2px solid var(--gold)' }}>{q.answer}</span> : <span className="note">Waiting for the founder</span>}</div>)}
                {me.role === 'investor' && <form action={askQuestion} className="col" style={{ gap: 8 }}><Back to={here} /><Hidden name="dealId" value={d.id} /><textarea className="in" name="text" required maxLength={1000} rows={2} placeholder="Ask the founder a question" aria-label="Your question" /><button className="btn sm o" style={{ alignSelf: 'flex-start' }}>Ask</button></form>}
              </Card>
            </>
          )}
        </div>
        <div className="col sticky">
          <Card title="The round" id="commit">
            <div className="rbig">{gbp(st.hard)}<small>committed of {gbp(st.round)}</small></div>
            <RoundMeter hard={st.hard} soft={st.soft} round={st.round} minClose={d.minClose} size="lg" />
            <MeterKey min={d.minClose > 0} />
            <div className="kv">
              <div><span>Soft-circled</span><b>{gbp(st.soft)}</b></div>
              <div><span>Investors in</span><b>{st.n}</b></div>
              {d.lead && <div><span>Lead investor</span><b>{d.lead}{d.leadAmount ? `, ${money(d.leadAmount)}` : ''}</b></div>}
            </div>
            {mine?.type === 'hard' && (() => { const spv = commits.filter((c) => c.type === 'hard').reduce((a, c) => a + c.amount, 0); return spv ? <p className="note" style={{ margin: 0 }}>Your share of the Dealflo SPV: <b>{pct((mine.amount / spv) * 100)}</b>{d.valuation ? <>, about <b>{pct((mine.amount / (d.valuation + d.round)) * 100, 2)}</b> of the company after the round</> : null}.</p> : null; })()}
            {d.preCommitted > 0 && <p className="note" style={{ margin: 0 }}>Includes {money(d.preCommitted)} the company reports as committed outside Dealflo.</p>}
            {d.minClose > 0 && <p className="note" style={{ margin: 0 }}>Minimum close {money(d.minClose)}: below it, no investor money moves.</p>}
            {me.role === 'investor' && open && isOpen(d) && !mine?.funds && (
              <form action={commit} className="col" style={{ gap: 10 }}><Back to={here} /><Hidden name="dealId" value={d.id} />
                <label className="f">Amount (£)<input name="amount" type="number" min={d.minTicket || 1} step={500} required defaultValue={mine?.amount ?? (d.minTicket || '')} /></label>
                <fieldset className="roles"><legend className="sr">Type</legend>
                  <label><input type="radio" name="type" value="soft" defaultChecked={mine?.type !== 'hard'} /><span>Soft-circle</span></label>
                  <label><input type="radio" name="type" value="hard" defaultChecked={mine?.type === 'hard'} /><span>Commit</span></label></fieldset>
                <label className="check"><input type="checkbox" name="risk" required /><span>I understand I could lose all the money I invest, and the shares may be hard to sell.</span></label>
                <button className="btn g">{mine ? 'Update' : 'Submit'}</button>
                {reliefRate(d) > 0 && <p className="note" style={{ margin: 0 }}>{d.relief} relief could be worth about {pct(reliefRate(d) * 100, 0)} of what you invest. Check your eligibility with a tax adviser.</p>}
              </form>
            )}
            {mine && <p className="note" style={{ margin: 0 }}>Your {mine.type === 'hard' ? 'commitment' : 'soft-circle'}: <b>{gbp(mine.amount)}</b>{mine.funds ? ' · funds received' : ''}</p>}
            {mine && !mine.funds && <form action={withdrawCommit}><Back to={here} /><Hidden name="dealId" value={d.id} /><button className="btn xs o">Withdraw</button></form>}
          </Card>
          <p className="note"><b>Capital at risk.</b> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are illiquid. Dealflo does not give investment advice.</p>
        </div>
      </div>
      </div>
    </div>
  );
}

/** Where a chart's figures came from, and whether the team has checked them. */
function Source({ f }: { f: DealFacts }) {
  return <p className="src">{f.source === 'deck' ? `From the company’s pitch deck${f.deckName ? ` (${f.deckName})` : ''}` : 'Figures provided by the company'}.{f.checkedAt ? <Chip tone="ok">Checked by Dealflo {fmtDay(f.checkedAt)}</Chip> : <Chip>Not yet checked by Dealflo</Chip>}</p>;
}
