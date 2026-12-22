import { requireUser } from '@/lib/auth';
import { db, PROSPECT_KINDS, PROSPECT_STAGES, type Prospect } from '@/lib/db';
import { usersById } from '@/lib/data';
import { DEFAULT_TEMPLATES, gmail, mailto, merge, OPEN, OUTREACH_TARGET, SPOKEN } from '@/lib/outreach';
import { ago, fmtDay, today } from '@/lib/format';
import { Back, Bars, Card, Chip, Flash, Hidden, Meter, PageHeader, Stats, Table } from '@/components/ui';
import { addProspect, bulkProspects, deleteTemplate, importProspects, markSent, saveTemplate, updateProspect } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
const PAGE = 100;
const CALC = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk'}/tax-relief`;
const tone = (s: Prospect['stage']) => (s === 'Invested' || s === 'Signed up' ? 'ok' : s === 'Call booked' || s === 'Replied' ? 'gold' : s === 'Not now' ? '' : s === 'Contacted' ? 'blue' : 'ink') as 'ok' | 'gold' | '' | 'blue' | 'ink';

export default async function Outreach({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['irm']);
  const sp = await searchParams;
  const p = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string).slice(0, 80) : '');
  const stage = (PROSPECT_STAGES as readonly string[]).includes(p('stage')) ? p('stage') : '';
  const kind = (PROSPECT_KINDS as readonly string[]).includes(p('kind')) ? p('kind') : '';
  const owner = ['me', 'none', 'all'].includes(p('owner')) ? p('owner') : 'all';
  const q = p('q').toLowerCase();
  const page = Math.max(1, Math.min(1000, Number(p('page')) || 1));

  const [all, custom, users] = await Promise.all([db().list('prospects'), db().list('templates'), usersById()]);
  const templates = [...DEFAULT_TEMPLATES, ...custom.sort((a, b) => a.createdAt.localeCompare(b.createdAt))];
  const tpl = templates.find((t) => t.id === p('t')) ?? templates[0]!;
  const nm = (id?: string) => (id ? users.get(id)?.name ?? 'Team member' : '');
  const t0 = today();

  const count = (pred: (x: Prospect) => boolean) => all.filter(pred).length;
  const spoken = count((x) => SPOKEN.includes(x.stage) && x.kind !== 'Founder');
  const due = all.filter((x) => OPEN.includes(x.stage) && x.next && x.next <= t0 && (!x.ownerId || x.ownerId === me.id)).sort((a, b) => (a.next ?? '').localeCompare(b.next ?? ''));
  const list = all.filter((x) => (!stage || x.stage === stage) && (!kind || x.kind === kind) && (owner === 'all' || (owner === 'me' ? x.ownerId === me.id : !x.ownerId))
    && (!q || `${x.name} ${x.email} ${x.firm} ${x.tags.join(' ')} ${x.source}`.toLowerCase().includes(q)))
    .sort((a, b) => (a.next || '9999').localeCompare(b.next || '9999') || b.createdAt.localeCompare(a.createdAt));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);
  const qs = (extra: Record<string, string>) => '?' + new URLSearchParams(Object.entries({ q, stage, kind, owner, t: tpl.id, ...extra }).filter(([, v]) => v && v !== 'all')).toString();
  const back = '/outreach';

  const emailLinks = (x: Prospect) => {
    const subject = merge(tpl.subject, x, me, CALC), body = merge(tpl.body, x, me, CALC);
    return <span className="row" style={{ gap: 6 }}><a className="btn xs o" href={mailto(x.email, subject, body)}>Email</a><a className="btn xs o" href={gmail(x.email, subject, body)} target="_blank" rel="noopener noreferrer">Gmail</a></span>;
  };
  const sentForm = (x: Prospect) => (
    <form action={markSent} className="row" style={{ gap: 6 }}><Back to={back} /><Hidden name="id" value={x.id} />
      <select className="in" name="days" defaultValue="4" aria-label="Follow up in" style={{ padding: '4px 6px', fontSize: 13 }}><option value="2">Follow up in 2 days</option><option value="4">in 4 days</option><option value="7">in a week</option><option value="14">in 2 weeks</option></select>
      <button className="btn xs g">Mark sent</button></form>
  );

  return (
    <>
      <PageHeader icon="send" title="Investor outreach" sub="Import contact lists, email from your own inbox, and track every reply against the target.">
        <a className="btn sm o" href="/api/outreach">Download CSV</a>
      </PageHeader>
      <Flash sp={sp} />
      <Stats items={[['Contacts', all.length], ['Emailed', count((x) => x.sent > 0)], ['Spoken to', `${spoken} of ${OUTREACH_TARGET}`, spoken >= OUTREACH_TARGET ? 'ok' : 'gold'], ['Calls booked', count((x) => x.stage === 'Call booked')], ['Signed up', count((x) => x.stage === 'Signed up' || x.stage === 'Invested'), 'ok'], ['Follow-ups due', due.length, due.length ? 'bad' : '']]} />
      <Card title={`Progress to ${OUTREACH_TARGET} investors spoken to`} aside={<span className="note">Replied, booked a call, signed up or invested (founder leads not counted)</span>}><Meter value={(spoken / OUTREACH_TARGET) * 100} gold /></Card>

      <div className="split">
        <Card title="Follow-ups due today" aside={<span className="note">Yours and unassigned</span>}>
          <Table head={['Contact', 'Stage', 'Due', 'Email', '']} empty="Nothing due. Import a list or email someone new."
            rows={due.slice(0, 15).map((x) => [<span key="n"><b>{x.name}</b><br /><span className="note">{x.firm || x.email}</span></span>, <Chip key="s" tone={tone(x.stage)}>{x.stage}</Chip>, fmtDay(x.next), emailLinks(x), sentForm(x)])} />
        </Card>
        <Card title="Pipeline">
          <Bars rows={PROSPECT_STAGES.map((s) => [s, count((x) => x.stage === s)])} />
        </Card>
      </div>

      <Card title="Import contacts">
        <details open={!all.length}><summary className="btn sm o">Upload a CSV or paste rows</summary>
          <form action={importProspects} className="form" style={{ marginTop: 14 }}>
            <Back to={back} />
            <label className="f">CSV file<input type="file" name="file" accept=".csv,text/csv" /></label>
            <label className="f">Where they came from<input name="source" maxLength={80} placeholder="e.g. LinkedIn, Startup Grind, Aether" /></label>
            <label className="f">Type, if the file doesn&apos;t say<select name="kind" defaultValue="Angel">{PROSPECT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="f">Tags for everyone in this file<input name="tags" maxLength={200} placeholder="e.g. tax-year, london" /></label>
            <label className="f full">Or paste rows, with a header line<textarea name="csv" rows={4} placeholder={'Name,Email,Company,Title\nJane Smith,jane@example.com,Smith Capital,Partner'} /></label>
            <label className="check full"><input type="checkbox" name="mine" defaultChecked /><span>Assign these contacts to me</span></label>
            <p className="note full" style={{ margin: 0 }}>Columns are matched by name: Email is required; Name (or First name and Last name), Company, Title, Phone, LinkedIn, Type, Tags and Notes are optional. A LinkedIn connections export works as it is. Anyone already in the list is skipped, and anyone who already has a Dealflo account is marked as signed up.</p>
            <span className="row full"><button className="btn g">Import</button></span>
          </form>
        </details>
        <details><summary className="btn sm o">Add one contact</summary>
          <form action={addProspect} className="form" style={{ marginTop: 14 }}>
            <Back to={back} />
            <label className="f">Name<input name="name" maxLength={120} required /></label>
            <label className="f">Email<input name="email" type="email" maxLength={254} required /></label>
            <label className="f">Firm<input name="firm" maxLength={160} /></label>
            <label className="f">Type<select name="kind" defaultValue="Angel">{PROSPECT_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="f">LinkedIn<input name="linkedin" type="url" placeholder="https://www.linkedin.com/in/..." /></label>
            <label className="f">Where they came from<input name="source" maxLength={80} /></label>
            <span className="row full"><button className="btn g">Add</button></span>
          </form>
        </details>
      </Card>

      <Card title={`Contacts (${list.length})`}>
        <form className="row" role="search">
          <input className="in" name="q" defaultValue={q} placeholder="Search name, firm, tag" aria-label="Search contacts" style={{ flex: '1 1 200px' }} />
          <select className="in" name="stage" defaultValue={stage} aria-label="Stage"><option value="">All stages</option>{PROSPECT_STAGES.map((s) => <option key={s}>{s}</option>)}</select>
          <select className="in" name="kind" defaultValue={kind} aria-label="Type"><option value="">All types</option>{PROSPECT_KINDS.map((s) => <option key={s}>{s}</option>)}</select>
          <select className="in" name="owner" defaultValue={owner} aria-label="Owner"><option value="all">Everyone&apos;s</option><option value="me">Mine</option><option value="none">Unassigned</option></select>
          <select className="in" name="t" defaultValue={tpl.id} aria-label="Email template">{templates.map((t) => <option key={t.id} value={t.id}>Template: {t.name}</option>)}</select>
          <button className="btn sm o">Apply</button>
        </form>
        <form action={bulkProspects} id="bulk" className="row">
          <Back to={back} />
          <span className="note">With ticked contacts:</span>
          <select className="in" name="do" aria-label="Bulk action" defaultValue="sent"><option value="sent">Log as emailed</option><option value="assign">Assign to me</option><option value="stage">Move to stage…</option><option value="delete">Delete</option></select>
          <select className="in" name="stage" aria-label="Stage for bulk move" defaultValue="Contacted">{PROSPECT_STAGES.map((s) => <option key={s}>{s}</option>)}</select>
          <button className="btn sm o">Apply</button>
        </form>
        <Table head={['', 'Contact', 'Stage', '#Emails', 'Next', 'Owner', 'Email', '']} empty={all.length ? 'No contacts match the filter.' : 'Import a list to start.'}
          rows={shown.map((x) => [
            <input key="c" type="checkbox" name="ids" value={x.id} form="bulk" aria-label={`Select ${x.name}`} />,
            <span key="n"><b>{x.name}</b>{x.linkedin && <> · <a href={x.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></>}<br /><span className="note">{[x.title, x.firm].filter(Boolean).join(', ') || x.email} · {x.kind}{x.tags.length ? ` · ${x.tags.join(', ')}` : ''}</span></span>,
            <form key="s" action={updateProspect} className="row" style={{ gap: 4, flexWrap: 'nowrap' }}><Back to={back} /><Hidden name="id" value={x.id} />
              <select className="in" name="stage" defaultValue={x.stage} aria-label={`Stage for ${x.name}`} style={{ padding: '4px 6px', fontSize: 13 }}>{PROSPECT_STAGES.map((s) => <option key={s}>{s}</option>)}</select><button className="btn xs o">Set</button></form>,
            x.sent,
            x.next ? (x.next <= t0 && OPEN.includes(x.stage) ? <Chip key="d" tone="bad">{fmtDay(x.next)}</Chip> : fmtDay(x.next)) : '—',
            nm(x.ownerId) || <span key="o" className="note">Nobody</span>,
            emailLinks(x),
            <details key="m"><summary className="btn xs o">More</summary>
              <div className="col" style={{ gap: 8, marginTop: 8, minWidth: 260 }}>
                {sentForm(x)}
                <form action={updateProspect} className="col" style={{ gap: 6 }}><Back to={back} /><Hidden name="id" value={x.id} />
                  <label className="f">Next follow-up<input name="next" type="date" defaultValue={x.next ?? ''} /></label>
                  <label className="f">Owner<select name="owner" defaultValue={x.ownerId === me.id ? 'me' : x.ownerId ? 'keep' : 'none'}><option value="me">Me</option>{x.ownerId && x.ownerId !== me.id && <option value="keep">{nm(x.ownerId)}</option>}<option value="none">Nobody</option></select></label>
                  <label className="f">Add a note<textarea name="note" rows={2} maxLength={1000} /></label>
                  <span className="row"><button className="btn xs g">Save</button></span></form>
                {x.notes.length > 0 && <ul className="note" style={{ margin: 0, paddingLeft: 18 }}>{[...x.notes].reverse().slice(0, 5).map((n, i) => <li key={i}>{n.text} <i>({nm(n.by)}, {ago(n.at)})</i></li>)}</ul>}
                <span className="note">{x.email}{x.phone ? ` · ${x.phone}` : ''} · from {x.source} · added {fmtDay(x.createdAt)}{x.lastTouch ? ` · last touch ${ago(x.lastTouch)}` : ''}</span>
              </div></details>,
          ])} />
        {list.length > PAGE && <div className="row between"><span className="note">Showing {(page - 1) * PAGE + 1}–{Math.min(page * PAGE, list.length)} of {list.length}</span><span className="row">
          {page > 1 && <a className="btn xs o" href={qs({ page: String(page - 1) })}>Previous</a>}{page * PAGE < list.length && <a className="btn xs o" href={qs({ page: String(page + 1) })}>Next</a>}</span></div>}
      </Card>

      <Card title="Email templates" aside={<span className="note">Merge fields: {'{first_name} {name} {firm} {my_name} {calculator}'}</span>}>
        <p className="note" style={{ margin: 0 }}>Emails open in your own mail app or Gmail with the template filled in, so they come from you and replies land in your inbox. Then press <b>Mark sent</b> to log it and set the follow-up. {'{calculator}'} links to the public tax-relief calculator.</p>
        <Table head={['Template', 'Subject', '']} rows={templates.map((t) => [<b key="n">{t.name}</b>, t.subject,
          t.createdBy ? <details key="e"><summary className="btn xs o">Edit</summary><form action={saveTemplate} className="col" style={{ gap: 6, marginTop: 8, minWidth: 320 }}><Back to={back} /><Hidden name="id" value={t.id} />
            <input className="in" name="name" defaultValue={t.name} maxLength={80} required aria-label="Name" /><input className="in" name="subject" defaultValue={t.subject} maxLength={200} required aria-label="Subject" />
            <textarea className="in" name="body" rows={8} defaultValue={t.body} maxLength={5000} required aria-label="Body" /><span className="row"><button className="btn xs g">Save</button></span></form>
            <form action={deleteTemplate} style={{ marginTop: 6 }}><Back to={back} /><Hidden name="id" value={t.id} /><button className="btn xs o">Delete</button></form></details>
            : <details key="v"><summary className="btn xs o">View</summary><pre style={{ whiteSpace: 'pre-wrap', font: 'inherit', fontSize: 13.5, maxWidth: 520 }}>{t.body}</pre></details>])} />
        <details><summary className="btn sm o">New template</summary>
          <form action={saveTemplate} className="form" style={{ marginTop: 12 }}><Back to={back} />
            <label className="f">Name<input name="name" maxLength={80} required /></label>
            <label className="f">Subject<input name="subject" maxLength={200} required /></label>
            <label className="f full">Body<textarea name="body" rows={8} maxLength={5000} required defaultValue={'Hi {first_name},\n\n\n\nBest,\n{my_name}'} /></label>
            <span className="row full"><button className="btn g">Save template</button></span>
          </form>
        </details>
      </Card>
    </>
  );
}
