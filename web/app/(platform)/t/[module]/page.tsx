import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db, type Deal, type PublicUser, type Rec } from '@/lib/db';
import { usersById } from '@/lib/data';
import { canOpenDeal, visibleTo } from '@/lib/domain';
import { MODULE, canEdit, canSee, canWrite, type Field, type Module } from '@/lib/modules';
import { fmtDay, gbp, ago, fmtWhen as when } from '@/lib/format';
import { iconFor } from '@/components/Icon';
import { Back, Bars, Card, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { bookRecord, cancelBooking, deleteRecord, saveRecord } from '../../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;

function Input({ f, r, deals, members }: { f: Field; r?: Rec; deals: Deal[]; members: PublicUser[] }) {
  const v = r?.data[f.k];
  const dv = v === undefined || v === '' ? undefined : String(v);
  const full = f.type === 'long' ? ' full' : '';
  const label = <>{f.label}{f.req ? '' : <span className="note"> (optional)</span>}{f.help && <span className="note"> · {f.help}</span>}</>;
  if (f.type === 'long') return <label className={`f${full}`}>{label}<textarea name={f.k} rows={4} maxLength={5000} required={f.req} defaultValue={dv} /></label>;
  if (f.type === 'select') return <label className="f">{label}<select name={f.k} required={f.req} defaultValue={dv ?? (f.req ? f.options![0] : '')}>{!f.req && <option value="">—</option>}{f.options!.map((o) => <option key={o}>{o}</option>)}</select></label>;
  if (f.type === 'deal') return <label className="f">{label}<select name={f.k} required={f.req} defaultValue={dv ?? ''}><option value="">—</option>{deals.map((d) => <option key={d.id} value={d.id}>{d.company}</option>)}</select></label>;
  if (f.type === 'member') return <label className="f">{label}<select name={f.k} required={f.req} defaultValue={dv ?? ''}><option value="">—</option>{members.filter((m) => !f.roles || f.roles.includes(m.role)).map((m) => <option key={m.id} value={m.id}>{m.name}{m.org ? ` · ${m.org}` : ''} ({m.role === 'irm' ? 'Dealflo team' : m.role})</option>)}</select></label>;
  if (f.type === 'bool') return <label className="check"><input type="checkbox" name={f.k} defaultChecked={v === true} /><span>{f.label}</span></label>;
  const type = { text: 'text', money: 'number', number: 'number', date: 'date', datetime: 'datetime-local', url: 'url' }[f.type] ?? 'text';
  return <label className="f">{label}<input name={f.k} type={type} required={f.req} defaultValue={dv} min={f.type === 'money' || f.type === 'number' ? 0 : undefined} step={f.type === 'money' ? 'any' : undefined} maxLength={f.type === 'text' ? 300 : undefined} placeholder={f.type === 'url' ? 'https://' : undefined} /></label>;
}

function RecordForm({ m, r, me, deals, members, back }: { m: Module; r?: Rec; me: PublicUser; deals: Deal[]; members: PublicUser[]; back: string }) {
  return (
    <form action={saveRecord} className="form">
      <Back to={back} /><Hidden name="module" value={m.id} />{r && <Hidden name="id" value={r.id} />}
      {m.fields.filter((f) => !f.teamOnly || me.role === 'irm').map((f) => <Input key={f.k} f={f} r={r} deals={deals} members={members} />)}
      <span className="row full"><button className="btn g">{r ? 'Save' : `Add ${m.noun}`}</button></span>
    </form>
  );
}

export default async function Tool({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: SP }) {
  const { module } = await params;
  const m = MODULE.get(module);
  if (!m) notFound();
  const me = await requireUser(m!.read);
  const mod = m!;
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const [all, dealsAll, users] = await Promise.all([db().list('records', { module: mod.id }), db().list('deals'), usersById()]);
  const deals = dealsAll.filter((d) => visibleTo(d, me) && d.status !== 'draft');
  const dealById = new Map(dealsAll.map((d) => [d.id, d]));
  const members = [...users.values()].filter((u) => u.id !== me.id && !u.suspended).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 1000);
  const by = me.role === 'irm' && typeof sp.by === 'string' && users.has(sp.by) ? sp.by : '';
  let rows = all.filter((r) => canSee(mod, r, me) && (!by || r.userId === by));
  if (q) rows = rows.filter((r) => Object.values(r.data).join(' ').toLowerCase().includes(q) || (users.get(r.userId)?.name ?? '').toLowerCase().includes(q));
  rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const back = `/t/${mod.id}`;
  const sum = mod.summary?.(by || me.role !== 'irm' ? rows : rows.filter((r) => r.userId === me.id || mod.vis !== 'own'), { me, deals: dealsAll, users });
  const shown = mod.fields.filter((f) => f.list);
  const authors = me.role === 'irm' ? [...new Set(all.map((r) => r.userId))].map((id) => users.get(id)).filter((x): x is PublicUser => !!x) : [];
  const cell = (f: Field, r: Rec) => {
    const v = r.data[f.k];
    if (v === undefined || v === '') return <span className="note">—</span>;
    switch (f.type) {
      case 'money': return gbp(Number(v));
      case 'date': return fmtDay(String(v));
      case 'datetime': return when(String(v));
      case 'deal': { const d = dealById.get(String(v)); return d && canOpenDeal(d, me) ? <Link href={`/deals/${d.id}`}>{d.company}</Link> : d?.company ?? 'Deal'; }
      case 'member': return v === me.id ? <b>You</b> : <Link href={`/messages?with=${String(v)}`}>{users.get(String(v))?.name ?? 'Member'}</Link>;
      case 'url': return <a href={String(v)} target="_blank" rel="noopener noreferrer">Open ↗</a>;
      case 'bool': return v ? 'Yes' : 'No';
      case 'long': return String(v).length > 140 ? `${String(v).slice(0, 140)}…` : String(v);
      case 'select': return <Chip>{String(v)}</Chip>;
      default: return String(v);
    }
  };
  const showAuthor = mod.vis !== 'own' || me.role === 'irm';
  return (
    <>
      <PageHeader icon={iconFor(`/t/${module}`)} title={mod.title} sub={mod.sub} />
      <Flash sp={sp} />
      {sum?.stats && <Stats items={sum.stats} />}
      {(sum?.bars || sum?.table) && <div className={sum.bars && sum.table ? 'split' : undefined}>
        {sum.table && <Card title={sum.table.title}><Table head={sum.table.head} rows={sum.table.rows.map((r) => r.map(String))} /></Card>}
        {sum.bars && <Card title={sum.bars.title}><Bars rows={sum.bars.rows} fmt={sum.bars.money ? gbp : undefined} /></Card>}
      </div>}
      {sum?.note && <p className="note" style={{ margin: 0 }}>{sum.note}</p>}
      {canWrite(mod, me) && <Card title={`Add ${mod.noun}`}><details open={!rows.length}><summary className="btn sm o">New {mod.noun}</summary><div style={{ marginTop: 14 }}><RecordForm m={mod} me={me} deals={deals} members={members} back={back} /></div></details></Card>}
      <Card title={`${mod.title} · ${rows.length}`}>
        <form className="row" role="search"><input className="in" name="q" defaultValue={q} placeholder="Search" aria-label={`Search ${mod.title}`} style={{ flex: '1 1 200px' }} />
          {authors.length > 0 && <select className="in" name="by" defaultValue={by} aria-label="Member"><option value="">Everyone</option>{authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}
          <button className="btn sm o">Filter</button></form>
        <Table head={[...(showAuthor ? ['Posted by'] : []), ...shown.map((f) => (f.type === 'money' || f.type === 'number' ? '#' : '') + f.label), ...(mod.bookable ? ['Booking'] : []), '']} empty={canWrite(mod, me) ? `No ${mod.noun}s yet. Add the first one above.` : `No ${mod.noun}s yet.`}
          rows={rows.map((r) => {
            const booked = r.data.bookedBy ? String(r.data.bookedBy) : '';
            return [
              ...(showAuthor ? [<span key="a"><b>{r.userId === me.id ? 'You' : users.get(r.userId)?.name ?? 'Member'}</b><br /><span className="note">{ago(r.createdAt)}</span></span>] : []),
              ...shown.map((f) => cell(f, r)),
              ...(mod.bookable ? [booked ? (booked === me.id || canEdit(r, me)
                ? <form key="b" action={cancelBooking} className="row"><Back to={back} /><Hidden name="id" value={r.id} /><Chip tone="ok">{booked === me.id ? 'You' : users.get(booked)?.name ?? 'Booked'}</Chip><button className="btn xs o">Cancel</button></form>
                : <Chip key="b">Booked</Chip>)
                : mod.bookable.includes(me.role) && r.userId !== me.id ? <form key="b" action={bookRecord}><Back to={back} /><Hidden name="id" value={r.id} /><button className="btn xs g">Book</button></form> : <Chip key="b" tone="gold">Open</Chip>] : []),
              <span key="x" className="row" style={{ gap: 6 }}>
                {mod.fields.some((f) => f.type === 'long' && r.data[f.k]) && <details><summary className="btn xs o">Read</summary><div className="col" style={{ gap: 6, marginTop: 8, maxWidth: 520 }}>{mod.fields.filter((f) => f.type === 'long' && r.data[f.k]).map((f) => <div key={f.k}><span className="k">{f.label}</span><p style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>{String(r.data[f.k])}</p></div>)}</div></details>}
                {mod.contact && r.userId !== me.id && <Link className="btn xs o" href={`/messages?with=${r.userId}`}>Message</Link>}
                {canEdit(r, me) && <details><summary className="btn xs o">Edit</summary><div style={{ marginTop: 10, minWidth: 320 }}><RecordForm m={mod} r={r} me={me} deals={deals} members={members} back={back} />
                  <form action={deleteRecord} style={{ marginTop: 8 }}><Back to={back} /><Hidden name="id" value={r.id} /><button className="btn xs o">Delete</button></form></div></details>}
              </span>,
            ];
          })} />
      </Card>
    </>
  );
}
