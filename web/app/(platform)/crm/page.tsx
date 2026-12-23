import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { daysTo, fmtDay, gbp, money, addDays, today } from '@/lib/format';
import { usersById } from '@/lib/data';
import { Back, Card, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { logTouch, setCommission, snoozeTouch, touchDone } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Crm({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['irm']);
  const sp = await searchParams;
  const [touch, users, commits, deals] = await Promise.all([db().list('touch', { irmId: me.id }), usersById(), db().list('commits', { type: 'hard' }), db().list('deals')]);
  const nm = (id: string) => users.get(id)?.name ?? 'Member';
  const book = [...users.values()].filter((u) => u.role === 'investor' && u.irmId === me.id);
  const week = addDays(today(), 7);
  const agenda = touch.filter((t) => !t.done && t.next && t.next <= week).sort((a, b) => a.next.localeCompare(b.next));
  const rate = me.commissionPct ?? 0;
  const bookIds = new Set(book.map((b) => b.id));
  const cm = commits.filter((c) => bookIds.has(c.userId));
  const status = (c: (typeof cm)[number]) => (c.funds ? me.commStatus?.[c.id] ?? 'Due' : 'Waiting for funds');
  const sum = (k: string) => cm.filter((c) => status(c) === k).reduce((a, c) => a + (c.amount * rate) / 100, 0);
  return (
    <>
      <PageHeader icon="contact" title="CRM" sub="Your investors, follow-ups and commission." />
      <Flash sp={sp} />
      <Stats items={[['Investors in my book', String(book.length)], ['Due this week', String(agenda.length), agenda.some((t) => (daysTo(t.next) ?? 1) < 0) ? 'bad' : ''], ['Client capital committed', money(cm.reduce((a, c) => a + c.amount, 0))], ['Commission due', money(sum('Due')), 'gold'], ['Commission paid', money(sum('Paid')), 'ok']]} />
      <div className="split">
        <Card title="Agenda · next 7 days">
          <Table head={['Investor', 'What', 'When', '']} empty="Nothing due this week." rows={agenda.map((t) => { const dd = daysTo(t.next) ?? 0; return [nm(t.investorId), <span key="w">{t.kind} · {t.note}</span>,
            <Chip key="c" tone={dd < 0 ? 'bad' : dd === 0 ? 'gold' : ''}>{dd < 0 ? `${-dd}d overdue` : dd === 0 ? 'Today' : fmtDay(t.next)}</Chip>,
            <span key="a" className="row" style={{ gap: 6 }}><form action={touchDone}><Back to="/crm" /><Hidden name="id" value={t.id} /><button className="btn xs">Done</button></form><form action={snoozeTouch}><Back to="/crm" /><Hidden name="id" value={t.id} /><button className="btn xs o">+3 days</button></form><a className="btn xs o" href={`/messages?with=${t.investorId}`}>Message</a></span>]; })} />
        </Card>
        <Card title="Log a touchpoint">
          <form action={logTouch} className="col" style={{ gap: 8 }}><Back to="/crm" />
            <select className="in" name="investorId" required aria-label="Investor">{[...users.values()].filter((u) => u.role === 'investor').map((u) => <option key={u.id} value={u.id}>{u.name}{u.org ? ` · ${u.org}` : ''}</option>)}</select>
            <select className="in" name="kind" aria-label="Type">{['Call', 'Email', 'Meeting', 'Message', 'Event'].map((k) => <option key={k}>{k}</option>)}</select>
            <textarea className="in" name="note" required rows={2} maxLength={500} placeholder="What happened" aria-label="What happened" />
            <label className="f">Next follow-up<input name="next" type="date" defaultValue={addDays(today(), 7)} /></label>
            <button className="btn sm" style={{ alignSelf: 'flex-start' }}>Log</button></form>
        </Card>
      </div>
      <Card title="Commission" aside={!rate ? <a className="note" href="/profile">Set your rate on your profile</a> : <span className="note">{rate}% of client capital, once funds are received</span>}>
        <Table head={['Investor', 'Deal', '#Committed', '#Commission', 'Status']} empty="No client commitments yet. Add investors to your book from Matchmaking." rows={cm.map((c) => [nm(c.userId), deals.find((d) => d.id === c.dealId)?.company ?? '', gbp(c.amount), gbp((c.amount * rate) / 100),
          c.funds ? <form key="s" action={setCommission} className="row" style={{ gap: 6 }}><Back to="/crm" /><Hidden name="id" value={c.id} /><select className="in" name="status" defaultValue={status(c)} aria-label="Commission status">{['Due', 'Invoiced', 'Paid'].map((s) => <option key={s}>{s}</option>)}</select><button className="btn xs o">Save</button></form> : <Chip key="s">Waiting for funds</Chip>])} />
      </Card>
    </>
  );
}
