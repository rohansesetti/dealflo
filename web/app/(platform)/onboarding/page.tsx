import type { ReactNode } from 'react';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { INVESTOR_CATEGORIES } from '@/lib/db/types';
import { BANK, drawQuiz, nextAttemptAt, onboarding, personalWarning, QUIZ_PASS, QUIZ_SIZE, RISK_WARNING } from '@/lib/onboarding';
import { identityProvider } from '@/lib/integrations/identity';
import { fmtDay } from '@/lib/format';
import { Back, Card, Chip, Flash, PageHeader } from '@/components/ui';
import { certifyInvestor, confirmOffers, requestOffers, startIdentity, submitQuiz } from '../actions';

export const dynamic = 'force-dynamic';
type SP = Promise<Record<string, string | string[] | undefined>>;
const STATEMENTS: Record<string, string> = {
  'High net worth': 'In the last financial year I had an annual income of £100,000 or more, or net assets of £250,000 or more (not counting my home or pension).',
  Sophisticated: 'I have the knowledge and experience to understand the risks of investing in unlisted companies, for example as a business angel or a director of a company with turnover of at least £1 million.',
  Restricted: 'In the next 12 months I will not invest more than 10% of my net assets in unlisted shares and similar investments.',
};
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

export default async function Onboarding({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor']);
  const sp = await searchParams;
  const o = onboarding(me);
  const wait = nextAttemptAt(me);
  const last = me.quiz?.attempts.at(-1);
  const quiz = drawQuiz(Date.now() ^ me.id.length * 7919);
  const step = (n: number, done: boolean, title: string, body: ReactNode, id: string) => (
    <section className="card col" id={id} aria-labelledby={`${id}-h`}>
      <div className="row between"><h2 className="s" id={`${id}-h`}><span style={{ color: 'var(--muted)', marginRight: 8 }}>{n}</span>{title}</h2>{done ? <Chip tone="ok">Done</Chip> : <Chip>To do</Chip>}</div>
      {body}
    </section>
  );

  return (
    <>
      <PageHeader icon="shield" title="Get set up to invest" sub="UK rules for early-stage investments ask for four things before we show you a deal. You can do them in any order, and the 24 hours run while you do the rest." />
      <Flash sp={sp} />
      <p className="note" style={{ margin: 0, padding: '12px 14px', borderRadius: 10, background: 'var(--goldbg)', color: 'var(--gold2)', fontWeight: 550 }}>{RISK_WARNING} <Link href="/risk">Take 2 mins to learn more</Link></p>

      {step(1, o.status, 'Your investor status', o.status ? <p style={{ margin: 0 }}>You confirmed you are a <b>{me.investorCategory}</b> investor on {fmtDay(me.investorCertifiedAt!)}.</p> : (
        <form action={certifyInvestor} className="col"><Back to="/onboarding" />
          <p className="note" style={{ margin: 0 }}>{me.investorCertifiedAt ? `You last confirmed this on ${fmtDay(me.investorCertifiedAt)}. It lasts a year, so please choose the statement that’s true now.` : 'Choose the statement that applies to you. We keep a record of it, and ask again every year.'}</p>
          {INVESTOR_CATEGORIES.map((c, i) => <label key={c} className="check"><input type="radio" name="category" value={c} defaultChecked={i === 0} /><span><b>{c} investor.</b> {STATEMENTS[c]}</span></label>)}
          <label className="check"><input type="checkbox" name="confirm" required /><span>I confirm the statement I chose is true.</span></label>
          <label className="check"><input type="checkbox" name="risk" required /><span>I understand I could lose all the money I invest, and that I may not be able to sell the shares.</span></label>
          <button className="btn" style={{ alignSelf: 'flex-start' }}>Confirm my status</button></form>), 'status')}

      {step(2, o.identity, 'Verify your identity', o.identity ? <p style={{ margin: 0 }}>Verified on {fmtDay(me.kyc!.at)}.</p> : (
        <div className="col">
          {me.kyc?.status === 'pending' && <p style={{ margin: 0 }}><b>In progress.</b> {me.kyc.provider === 'manual' ? 'The team will contact you to book a short video call. Have your passport or driving licence ready.' : 'We’ll update this page as soon as the check finishes.'}</p>}
          {me.kyc?.status === 'failed' && <p style={{ margin: 0, color: 'var(--down)' }}><b>The check didn’t go through.</b> {me.kyc.note ?? ''} You can try again.</p>}
          {me.kyc?.status !== 'pending' && <p className="note" style={{ margin: 0 }}>{identityProvider() === 'stripe' ? 'You’ll take a photo of your passport or driving licence and a quick selfie. It takes about two minutes.' : 'We check your passport or driving licence on a short video call.'}</p>}
          <form action={startIdentity}><Back to="/onboarding" /><button className="btn">{me.kyc?.status === 'pending' ? 'Start again' : identityProvider() === 'stripe' ? 'Verify my identity' : 'Book my ID check'}</button></form>
        </div>), 'identity')}

      {step(3, o.quiz, 'Check you understand the risks', o.quiz ? <p style={{ margin: 0 }}>Passed on {fmtDay(me.quiz!.passedAt!)}.</p> : (
        <div className="col" style={{ gap: 16 }}>
          <p className="note" style={{ margin: 0 }}>{QUIZ_SIZE} questions about investing in early-stage companies. Get {QUIZ_PASS} right to pass. If you don&apos;t pass, you can try once more straight away, then again after 24 hours. The questions change each time.</p>
          {last && !me.quiz?.passedAt && last.wrong?.length ? (
            <div className="col" style={{ gap: 6, padding: '12px 14px', borderRadius: 10, background: 'var(--mist)' }}>
              <b>Last time: {last.score} of {last.of}. Worth knowing:</b>
              <ul style={{ margin: 0, paddingLeft: 18 }}>{last.wrong.map((w) => { const q = BANK.find((x) => x.id === w); return q ? <li key={w}>{q.why}</li> : null; })}</ul>
            </div>) : null}
          {wait ? <p style={{ margin: 0 }}><b>You can try again from {when(wait)}.</b> Use the time to read <Link href="/risk">the risk summary</Link>.</p> : (
            <form action={submitQuiz} className="col" style={{ gap: 18 }}><Back to="/onboarding" />
              {quiz.map(({ q, order }, i) => (
                <fieldset key={q.id} style={{ border: 0, margin: 0, padding: 0 }} className="col">
                  <legend style={{ fontWeight: 600, marginBottom: 8 }}>{i + 1}. {q.q}</legend>
                  {order.map((ai) => <label key={ai} className="check"><input type="radio" name={`q_${q.id}`} value={ai} required /><span>{q.a[ai]}</span></label>)}
                </fieldset>
              ))}
              <button className="btn" style={{ alignSelf: 'flex-start' }}>Submit answers</button>
            </form>)}
        </div>), 'quiz')}

      {step(4, o.confirmed, 'Take 24 hours, then confirm', o.confirmed ? <p style={{ margin: 0 }}>Confirmed on {fmtDay(me.offerConfirmedAt!)}.</p> : !o.requested ? (
        <form action={requestOffers} className="col"><Back to="/onboarding" />
          <div style={{ padding: '16px 18px', borderRadius: 12, border: '1px solid var(--line2)' }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{personalWarning(me.name)}</p>
            <p className="note" style={{ margin: '6px 0 0' }}><Link href="/risk">Take 2 mins to learn more</Link></p>
          </div>
          <label className="check"><input type="checkbox" name="understand" required /><span>I&apos;ve read this. Start my 24 hours.</span></label>
          <button className="btn" style={{ alignSelf: 'flex-start' }}>Start my 24 hours</button>
        </form>
      ) : !o.cooled ? (
        <p style={{ margin: 0 }}><b>Your 24 hours end {when(o.coolEnds)}.</b> Come back then to confirm you still want to see investments. Meanwhile you can finish the other steps.</p>
      ) : (
        <form action={confirmOffers} className="col"><Back to="/onboarding" />
          <p style={{ margin: 0 }}>Your 24 hours are up. If you still want to see early-stage investments, confirm below.</p>
          <button className="btn g" style={{ alignSelf: 'flex-start' }}>Yes, show me investments</button>
        </form>
      ), 'cooling')}

      {o.done && <Card><b>You&apos;re all set.</b><Link className="btn g" href="/deals" style={{ alignSelf: 'flex-start' }}>Go to the marketplace</Link></Card>}
    </>
  );
}
