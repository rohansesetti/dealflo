import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db, DOC_FOLDERS } from '@/lib/db';
import { CLOSING_STEPS } from '@/lib/closing';
import { dealStats, heat, reliefRate } from '@/lib/domain';
import { ago, fmtDay, gbp, money, today } from '@/lib/format';
import { usersById } from '@/lib/data';
import { DealForm } from '@/components/DealForm';
import { DealExtras } from '@/components/DealExtras';
import { PitchEditor } from '@/components/PitchEditor';
import { FactsEditor } from '@/components/FactsEditor';
import { deckReaderOn } from '@/lib/deck';
import { accountsSeries } from '@/lib/facts';
import { STATUS_LABEL, statusTone } from '@/components/DealCard';
import { Back, Card, Chip, Flash, Hidden, Meter, PageHeader, Stats, Table } from '@/components/ui';
import { addDoc, answerQuestion, removeDoc, sendUpdate, setClosingStep } from '../../actions';

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function ManageDeal({ params, searchParams }: P) {
  const me = await requireUser(['founder', 'irm']);
  const { id } = await params, sp = await searchParams;
  const d = /^[A-Za-z0-9_-]{1,120}$/.test(id) ? await db().get('deals', id) : null;
  if (!d || (me.role !== 'irm' && d.founderId !== me.id)) notFound();
  const here = `/my-deals/${d.id}`;
  const [commits, docs, questions, ndas, views, updates, users] = await Promise.all([db().list('commits', { dealId: d.id }), db().list('docs', { dealId: d.id }), db().list('questions', { dealId: d.id }), db().list('ndas', { dealId: d.id }), db().list('views', { dealId: d.id }), db().list('updates', { dealId: d.id }), usersById()]);
  const st = dealStats(d, commits);
  const nm = (uid: string) => users.get(uid)?.name ?? 'Member';
  const ppl = new Map<string, { views: number; docs: number; nda: number; q: number; soft: number; hard: number; last: string }>();
  const g = (uid: string) => { if (!ppl.has(uid)) ppl.set(uid, { views: 0, docs: 0, nda: 0, q: 0, soft: 0, hard: 0, last: '' }); return ppl.get(uid)!; };
  const touch = (x: { last: string }, at: string) => { if (at > x.last) x.last = at; };
  views.forEach((v) => { const x = g(v.userId); x.views += v.count; x.docs += v.docs.length; touch(x, v.last); });
  ndas.forEach((n) => { const x = g(n.userId); x.nda++; touch(x, n.createdAt); });
  questions.forEach((q) => { const x = g(q.userId); x.q++; touch(x, q.createdAt); });
  commits.forEach((c) => { const x = g(c.userId); x[c.type] += c.amount; touch(x, c.createdAt); });
  const eng = [...ppl.entries()].map(([uid, x]) => ({ uid, ...x, h: heat(x) })).sort((a, b) => b.h - a.h);
  const open = questions.filter((q) => !q.answer);
  return (
    <>
      <nav className="note"><Link href="/my-deals">{me.role === 'irm' ? 'All deals' : 'My deals'}</Link> / {d.company}</nav>
      <PageHeader title={d.company} sub={d.tagline}><Chip tone={statusTone(d.status)}>{STATUS_LABEL[d.status]}</Chip><Link className="btn sm o" href={`/deals/${d.id}`}>View as investor</Link></PageHeader>
      <Flash sp={sp} />
      <Stats items={[['Committed', money(st.hard), 'ok'], ['Soft-circled', money(st.soft)], ['Of round', `${Math.round(st.pct)}%`], ['NDAs signed', String(ndas.length)], ['Open questions', String(open.length), open.length ? 'bad' : '']]} />
      <DealExtras d={d} me={me} investors={[...users.values()].filter((u) => u.role === 'investor')} />
      <PitchEditor d={d} back={here} />
      <FactsEditor d={d} me={me} reader={deckReaderOn()} months={accountsSeries(await db().list('records', { userId: d.founderId })).months.length} back={here} />
      <Card title="Investor engagement" id="engagement" aside={<span className="note">Who is warming up, so you know who to follow up</span>}>
        <Table head={['Investor', 'Interest', '#Views', '#Docs opened', '#Questions', 'Commitment', 'Last active', '']} empty="No investor activity yet." rows={eng.map((x) => [
          <span key="n"><b>{nm(x.uid)}</b><br /><span className="note">{users.get(x.uid)?.org}</span></span>,
          <div key="h" className="col" style={{ gap: 4, minWidth: 90 }}><Meter value={x.h} gold={x.h >= 60} /><span className="note">{x.h >= 60 ? 'Hot' : x.h >= 30 ? 'Warm' : 'Cold'}</span></div>,
          x.views, x.docs, x.q, x.hard ? <Chip key="c" tone="ink">{money(x.hard)}</Chip> : x.soft ? <Chip key="c" tone="blue">Soft {money(x.soft)}</Chip> : x.nda ? <Chip key="c">NDA signed</Chip> : '—', ago(x.last),
          x.hard ? '' : <Link key="f" className="btn xs o" href={`/messages?with=${x.uid}`}>Follow up</Link>])} />
      </Card>
      <div className="split">
        <div className="col">
          <Card title={`Questions · ${open.length} open`} id="questions">
            {questions.length ? questions.sort((a, b) => Number(!!a.answer) - Number(!!b.answer)).map((q) => <div key={q.id} className="col" style={{ gap: 6, paddingBottom: 10, borderBottom: '1px solid var(--line)' }}><b>{q.text}</b><span className="note">{nm(q.userId)} · {ago(q.createdAt)}</span>
              {q.answer ? <span style={{ paddingLeft: 12, borderLeft: '2px solid var(--gold)' }}>{q.answer}</span> : <form action={answerQuestion} className="col" style={{ gap: 6 }}><Back to={here} /><Hidden name="id" value={q.id} /><textarea className="in" name="answer" rows={2} required maxLength={2000} aria-label="Your answer" placeholder="Your answer is shown to every investor in the room" /><button className="btn xs" style={{ alignSelf: 'flex-start' }}>Post answer</button></form>}</div>) : <p className="note" style={{ margin: 0 }}>No questions yet.</p>}
          </Card>
          <Card title="Send an update to investors">
            <p className="note" style={{ margin: 0 }}>Goes by message to the {ndas.length} investor{ndas.length === 1 ? '' : 's'} who signed the NDA, and shows in the data room.</p>
            <form action={sendUpdate} className="form"><Back to={here} /><Hidden name="dealId" value={d.id} /><label className="f full">Headline<input name="title" required maxLength={200} placeholder="e.g. Lead investor confirmed" /></label><label className="f full">Update<textarea name="body" required rows={4} maxLength={4000} /></label><button className="btn g full" style={{ justifySelf: 'start' }} disabled={!ndas.length}>Send to {ndas.length} investor{ndas.length === 1 ? '' : 's'}</button></form>
            {updates.map((u) => <div key={u.id} className="col" style={{ gap: 2 }}><b>{u.title}</b><span className="note">{ago(u.createdAt)} · to {u.sentTo}</span></div>)}
          </Card>
        </div>
        <Card title={`Data room · ${docs.length}`} id="docs">
          {DOC_FOLDERS.map((f) => { const l = docs.filter((x) => x.folder === f); return l.length ? <div key={f} className="col" style={{ gap: 6 }}><span className="k">{f}</span>{l.map((x) => <div key={x.id} className="row between"><a href={`/api/docs/${x.id}`} target="_blank" rel="noopener">{x.name}</a><form action={removeDoc}><Back to={here} /><Hidden name="id" value={x.id} /><button className="btn xs o">Remove</button></form></div>)}</div> : null; })}
          <form action={addDoc} className="col" style={{ gap: 8 }}><Back to={here} /><Hidden name="dealId" value={d.id} />
            <input className="in" name="name" required maxLength={120} placeholder="Name, e.g. Financial model v3" aria-label="Document name" />
            <select className="in" name="folder" aria-label="Folder">{DOC_FOLDERS.map((f) => <option key={f}>{f}</option>)}</select>
            <input className="in" name="url" type="url" required placeholder="https:// link (Drive, DocSend, Dropbox…)" aria-label="Link" />
            <button className="btn sm" style={{ alignSelf: 'flex-start' }}>Add to data room</button></form>
          <p className="note" style={{ margin: 0 }}>Investors only see documents after signing the NDA. Every open is logged.</p>
        </Card>
      </div>
      {me.role === 'irm' && commits.some((c) => c.type === 'hard') && (
        <Card title="Closing tracker">
          <p className="note" style={{ margin: 0 }}>Investors see these steps on their portfolio and get an email each time you mark one done.</p>
          <Table head={['Investor', '#Committed', 'Documents signed', 'Payment received', 'Shares issued', 'Certificate ready']} rows={commits.filter((c) => c.type === 'hard').map((c) => [nm(c.userId), gbp(c.amount),
            ...CLOSING_STEPS.map((k) => k === 'cert' && !reliefRate(d) ? 'No relief' : <form key={k} action={setClosingStep}><Back to={here} /><Hidden name="id" value={c.id} /><Hidden name="step" value={k} />{!c[k] && <Hidden name="value" value="on" />}{k === 'issued' && !c[k] && <input className="in" type="date" name="issuedOn" required max={today()} aria-label="Date the shares were issued" style={{ marginBottom: 6 }} />}<button className={`btn xs ${c[k] ? '' : 'o'}`}>{c[k] ? (k === 'issued' && c.issuedOn ? `✓ ${fmtDay(c.issuedOn)}` : '✓ Yes') : 'Mark done'}</button></form>)])} />
        </Card>
      )}
      <details className="card"><summary style={{ cursor: 'pointer', fontWeight: 600 }}>Edit deal details</summary><div style={{ marginTop: 16 }}><DealForm d={d} role={me.role} back={here} /></div></details>
    </>
  );
}
