import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, SECTORS, STAGES, type Deal, type DealRequest, type PublicUser } from '@/lib/db';
import { usersById } from '@/lib/data';
import { describe, matchesFor, requestFit } from '@/lib/requests';
import { ago, fmtDay, money } from '@/lib/format';
import { Back, Bars, Card, Chip, Empty, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { deleteRequest, handleRequest, readAlerts, saveRequest, toggleRequest } from '../actions';
import { onboarded } from '@/lib/onboarding';

type SP = Promise<Record<string, string | string[] | undefined>>;

function RequestForm({ r }: { r?: DealRequest }) {
  return (
    <form action={saveRequest} className="form">
      <Back to="/requests" />
      {r && <Hidden name="id" value={r.id} />}
      <label className="f full">Name this request<input name="title" maxLength={120} defaultValue={r?.title ?? ''} placeholder="e.g. SEIS consumer brands before April" /></label>
      <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Sectors (leave blank for any)</legend><div className="row">{SECTORS.map((s) => <label key={s} className="check"><input type="checkbox" name="sectors" value={s} defaultChecked={r?.sectors.includes(s)} /><span>{s}</span></label>)}</div></fieldset>
      <fieldset className="full" style={{ border: 0, padding: 0, margin: 0 }}><legend className="k">Stages (leave blank for any)</legend><div className="row">{STAGES.map((s) => <label key={s} className="check"><input type="checkbox" name="stages" value={s} defaultChecked={r?.stages.includes(s)} /><span>{s}</span></label>)}</div></fieldset>
      <label className="f">Tax relief<select name="relief" defaultValue={r?.relief ?? 'Any'}><option value="Any">Any</option><option value="SEIS">SEIS</option><option value="EIS">EIS</option></select></label>
      <label className="f">Your cheque size (£)<input name="ticket" type="number" min={0} step={1000} defaultValue={r?.ticket || ''} placeholder="e.g. 25000" /></label>
      <label className="f">Highest valuation (£)<input name="maxValuation" type="number" min={0} step={100000} defaultValue={r?.maxValuation || ''} placeholder="Any" /></label>
      <label className="f">Keywords<input name="keywords" maxLength={200} defaultValue={r?.keywords ?? ''} placeholder="e.g. food, retail, AI" /></label>
      <label className="check full"><input type="checkbox" name="askTeam" defaultChecked={r?.askTeam} /><span>Ask the team to look for this too, including deals not listed yet</span></label>
      <span className="row full"><button className="btn g">{r ? 'Save changes' : 'Save request'}</button></span>
    </form>
  );
}

const DealRows = ({ r, deals }: { r: DealRequest; deals: Deal[] }) => (
  <Table head={['Company', 'Deal', '#Round', '#Min ticket', 'Closes', 'Why it fits']} empty="Nothing fits yet. You'll get an alert when a deal does."
    rows={deals.map((d) => [<Link key="c" href={`/deals/${d.id}`}><b>{d.company}</b></Link>, `${d.sector} · ${d.stage} · ${d.relief}`, money(d.round), money(d.minTicket), fmtDay(d.closes), requestFit(r, d).why.join(' · ') || 'Open request'])} />
);

async function InvestorView({ me, sp }: { me: PublicUser; sp: Record<string, string | string[] | undefined> }) {
  const [requests, alerts, deals] = await Promise.all([db().list('requests', { userId: me.id }), db().list('alerts', { userId: me.id }), db().list('deals')]);
  const certified = onboarded(me);
  const unread = alerts.filter((a) => !a.read).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byId = new Map(deals.map((d) => [d.id, d]));
  const reqName = new Map(requests.map((r) => [r.id, r.title]));
  return (
    <>
      <PageHeader icon="search" title="Deal requests" sub="Tell us what you're looking for. When a reviewed deal that fits goes live, it shows up here and on your dashboard." />
      <Flash sp={sp} />
      {!certified && <div className="card col"><b>Finish getting set up to see which deals match.</b><p className="note" style={{ margin: 0 }}>You can save requests now. Deal names appear once you&apos;re set up.</p><span className="row"><Link className="btn sm g" href="/onboarding">Get set up</Link></span></div>}
      {unread.length > 0 && (
        <Card title={`New matches (${unread.length})`} aside={<form action={readAlerts}><Back to="/requests" /><button className="btn xs o">Mark all as read</button></form>}>
          <Table head={['Deal', 'Matches', 'Went live']} rows={unread.map((a) => { const d = byId.get(a.dealId); return [
            d && certified ? <Link key="d" href={`/deals/${d.id}`}><b>{d.company}</b> <span className="note">{d.sector} · {d.stage} · {d.relief}</span></Link> : <span key="d" className="note">A deal (finish getting set up to see it)</span>,
            reqName.get(a.requestId) ?? 'Your request', ago(a.createdAt)]; })} />
        </Card>
      )}
      <Card title="New request"><details open={!requests.length}><summary className="btn sm o">Describe a deal you&apos;re looking for</summary><div style={{ marginTop: 14 }}><RequestForm /></div></details></Card>
      {requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => {
        const m = matchesFor(r, deals);
        return (
          <Card key={r.id} title={r.title} aside={<span className="row">
            {r.active ? <Chip tone="ok">Alerts on</Chip> : <Chip>Paused</Chip>}
            {r.askTeam && (r.handledAt ? <Chip tone="ink">Team replied {ago(r.handledAt)}</Chip> : <Chip tone="gold">Team looking</Chip>)}
          </span>}>
            <span className="note">{describe(r)}</span>
            {r.teamNote && <p className="flash ok" style={{ margin: 0 }}>Team: {r.teamNote}</p>}
            {certified ? <DealRows r={r} deals={m} /> : <p className="note" style={{ margin: 0 }}>{m.length} live deal{m.length === 1 ? '' : 's'} fit{m.length === 1 ? 's' : ''} this request.</p>}
            <div className="row">
              <form action={toggleRequest}><Back to="/requests" /><Hidden name="id" value={r.id} /><button className="btn xs o">{r.active ? 'Pause alerts' : 'Turn alerts on'}</button></form>
              <details><summary className="btn xs o">Edit</summary><div style={{ marginTop: 12 }}><RequestForm r={r} /></div></details>
              <form action={deleteRequest}><Back to="/requests" /><Hidden name="id" value={r.id} /><button className="btn xs o">Delete</button></form>
            </div>
          </Card>
        );
      })}
    </>
  );
}

async function TeamView({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const [requests, deals, users] = await Promise.all([db().list('requests'), db().list('deals'), usersById()]);
  const active = requests.filter((r) => r.active);
  const who = (r: DealRequest) => { const u = users.get(r.userId); return <span key="w"><b>{u?.name ?? 'Investor'}</b>{u?.org ? <span className="note"> · {u.org}</span> : null}</span>; };
  const asking = active.filter((r) => r.askTeam && !r.handledAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const unmet = active.filter((r) => !matchesFor(r, deals).length);
  const count = (pick: (r: DealRequest) => string[]) => { const m = new Map<string, number>(); active.forEach((r) => pick(r).forEach((k) => m.set(k, (m.get(k) ?? 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const tickets = active.filter((r) => r.ticket).map((r) => r.ticket).sort((a, b) => a - b);
  const median = tickets.length ? tickets[Math.floor(tickets.length / 2)]! : 0;
  return (
    <>
      <PageHeader icon="search" title="Deal requests" sub="What investors have told us they want. Use it to choose which founders to bring on next." />
      <Flash sp={sp} />
      <Stats items={[['Active requests', active.length], ['Investors asking the team', asking.length, asking.length ? 'gold' : ''], ['Not matched by any live deal', unmet.length, unmet.length ? 'bad' : ''], ['Typical cheque', median ? money(median) : '—']]} />
      <div className="split">
        <Card title="Most wanted sectors"><Bars rows={count((r) => (r.sectors.length ? r.sectors : ['Any sector']))} /></Card>
        <Card title="Tax relief wanted"><Bars rows={count((r) => [r.relief === 'Any' ? 'No preference' : r.relief])} /></Card>
      </div>
      <Card title="Investors asking the team to find a deal">
        <Table head={['Investor', 'Looking for', '#Live matches', 'Asked', '']} empty="Nobody is waiting on the team."
          rows={asking.map((r) => [who(r), <span key="l"><b>{r.title}</b><br /><span className="note">{describe(r)}</span></span>, matchesFor(r, deals).length, ago(r.createdAt),
            <details key="a"><summary className="btn xs g">Reply</summary><form action={handleRequest} className="col" style={{ gap: 6, marginTop: 8, minWidth: 240 }}><Back to="/requests" /><Hidden name="id" value={r.id} />
              <textarea className="in" name="note" rows={3} maxLength={1000} placeholder="e.g. Two founders in review that fit; we'll send them next week." aria-label="Note to the investor" />
              <span className="row"><button className="btn xs g">Send and mark handled</button></span></form></details>])} />
      </Card>
      <Card title="Demand with no live deal yet" aside={<span className="note">Founders to look for</span>}>
        <Table head={['Investor', 'Looking for', 'Since']} empty="Every active request has at least one live deal."
          rows={unmet.map((r) => [who(r), <span key="l"><b>{r.title}</b><br /><span className="note">{describe(r)}</span></span>, fmtDay(r.createdAt)])} />
      </Card>
      <Card title="All requests">
        <Table head={['Investor', 'Request', '#Live matches', 'Status']} empty="No investor has saved a request yet."
          rows={requests.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => [who(r), <span key="l"><b>{r.title}</b><br /><span className="note">{describe(r)}</span></span>, matchesFor(r, deals).length, r.active ? <Chip key="s" tone="ok">Active</Chip> : <Chip key="s">Paused</Chip>])} />
      </Card>
    </>
  );
}

export default async function Requests({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['investor', 'irm']);
  const sp = await searchParams;
  return me.role === 'irm' ? await TeamView({ sp }) : await InvestorView({ me, sp });
}
