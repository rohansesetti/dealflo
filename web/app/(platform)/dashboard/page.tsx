import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { snapshot } from '@/lib/data';
import { dealStats, reliefRate, todos, weekly } from '@/lib/domain';
import { ROLE_LABEL, type Role } from '@/lib/db/types';
import { daysTo, fmtDay, money } from '@/lib/format';
import { Back, Bars, Card, Flash, Hidden, Stats } from '@/components/ui';
import { Icon, iconFor } from '@/components/Icon';
import { addTask, deleteTask, dismissTodo, toggleTask } from '../actions';

const QUICK: Record<Role, [string, string][]> = {
  founder: [['New deal', '/my-deals'], ['Investor Ready™', '/ready'], ['Treasury', '/t/treasury'], ['Cap table', '/t/captable'], ['Messages', '/messages'], ['Support', '/support']],
  investor: [['Browse deals', '/deals'], ['Deal requests', '/requests'], ['Events', '/events'], ['Portfolio', '/portfolio'], ['Tax relief', '/relief'], ['Saved deals', '/saved']],
  irm: [['Outreach', '/outreach'], ['Pipeline', '/pipeline'], ['Applications', '/team'], ['Matchmaking', '/matching'], ['CRM', '/crm'], ['Reports', '/reports']],
  dealmaker: [['New introduction', '/intros'], ['Invite and earn', '/invite'], ['Playbook', '/courses'], ['Messages', '/messages']],
  advisor: [['My clients', '/t/clients'], ['Services', '/t/services'], ['Invoices', '/t/invoices'], ['Messages', '/messages'], ['Support', '/support']],
  student: [['Courses', '/courses'], ['Deal analyses', '/t/analyses'], ['Mentors', '/t/mentors'], ['Support', '/support']],
};

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const s = await snapshot(me);
  const list = todos(s);
  const tasks = [...s.tasks].sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9'));

  let stats: [string, string, ('ok' | 'bad' | 'gold' | '')?, string?][] = [];
  let activity: { createdAt: string }[] = [];
  let activityLabel = '';
  if (me.role === 'founder') {
    const mine = s.deals.filter((d) => d.founderId === me.id), ids = new Set(mine.map((d) => d.id));
    const t = mine.reduce((a, d) => { const x = dealStats(d, s.commits); return { r: a.r + x.round, h: a.h + x.hard, so: a.so + x.soft }; }, { r: 0, h: 0, so: 0 });
    stats = [['Raising', money(t.r), '', 'target'], ['Committed', money(t.h), 'ok', 'check'], ['Soft-circled', money(t.so), '', 'activity'], ['NDAs signed', String(s.ndas.filter((n) => ids.has(n.dealId)).length), '', 'lock']];
    activity = [...s.ndas.filter((n) => ids.has(n.dealId)), ...s.commits.filter((c) => ids.has(c.dealId))]; activityLabel = 'NDAs and commitments on your deals';
  } else if (me.role === 'investor') {
    const hard = s.commits.filter((c) => c.userId === me.id && c.type === 'hard');
    stats = [['Committed', money(hard.reduce((a, c) => a + c.amount, 0)), '', 'wallet'], ['Est. tax relief', money(hard.reduce((a, c) => a + reliefRate(s.deals.find((d) => d.id === c.dealId)) * c.amount, 0)), 'ok', 'percent'], ['NDAs signed', String(s.ndas.filter((n) => n.userId === me.id).length), '', 'lock'], ['Live deals', String(s.deals.filter((d) => d.status === 'live').length), '', 'compass']];
    activity = [...s.ndas.filter((n) => n.userId === me.id), ...s.commits.filter((c) => c.userId === me.id)]; activityLabel = 'Your NDAs and commitments';
  } else if (me.role === 'irm') {
    const due = s.touch.filter((t) => t.irmId === me.id && !t.done && t.next && (daysTo(t.next) ?? 1) <= 0).length;
    stats = [['Investors in my book', String(s.users.filter((u) => u.irmId === me.id).length), '', 'users'], ['Follow-ups due', String(due), due ? 'bad' : '', 'clock'], ['In review', String(s.deals.filter((d) => d.status === 'review').length), '', 'search'], ['New applications', String(s.applicationsNew), s.applicationsNew ? 'gold' : '', 'inbox']];
    activity = s.touch.filter((t) => t.irmId === me.id); activityLabel = 'Touchpoints you logged';
  } else if (me.role === 'dealmaker') {
    const mine = s.intros.filter((i) => i.userId === me.id);
    stats = [['Introductions', String(mine.length), '', 'share'], ['In progress', String(mine.filter((i) => ['Reviewing', 'Listed', 'Raising'].includes(i.status)).length), '', 'activity'], ['Earned', money(mine.reduce((a, i) => a + (i.commission ?? 0), 0)), 'ok', 'coins'], ['Paid', money(mine.filter((i) => i.paid).reduce((a, i) => a + (i.commission ?? 0), 0)), '', 'check']];
    activity = mine; activityLabel = 'Introductions you made';
  } else if (me.role === 'student') {
    const c = me.course ?? {};
    stats = [['Courses started', String(Object.keys(c).length), '', 'cap'], ['Lessons done', String(Object.values(c).reduce((a, l) => a + l.length, 0)), '', 'check']];
  }
  if (!activity.length && !activityLabel) { activity = s.tasks; activityLabel = 'Tasks you added'; }
  const now = new Date(), hr = Number(now.toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });

  return (
    <>
      <header className="ph"><div className="col" style={{ gap: 10 }}><span className="eye">{ROLE_LABEL[me.role]} · {today}</span>
        <h1>{greet}, {me.name.split(' ')[0]}<span style={{ color: 'var(--gold)' }}>.</span></h1></div></header>
      <nav className="qas" aria-label="Quick actions">{QUICK[me.role].map(([l, h]) => <Link key={h} className="qa" href={h}><span className="ic"><Icon name={iconFor(h)} size={17} /></span>{l}<Icon name="arrow" size={16} /></Link>)}</nav>
      <Flash sp={sp} />
      {stats.length > 0 && <Stats items={stats} />}
      <div className="split">
        <Card icon="clipboard" title={`To do · ${list.length}`} aside={<span className="note">Built from your activity</span>}>
          {list.length ? (
            <ul className="tdl">{list.slice(0, 10).map((t) => (
              <li key={t.id} className={t.tone}><span className="tdd" aria-hidden="true" />
                <span className="grow"><b>{t.text}</b>{t.sub && <span className="note">{t.sub}</span>}</span>
                <span className="row" style={{ flexWrap: 'nowrap', gap: 6 }}><Link className="btn xs" href={t.href}>Open</Link>
                  <form action={dismissTodo}><Back to="/dashboard" /><Hidden name="todo" value={t.id} /><button className="btn xs o" aria-label={`Dismiss: ${t.text}`}>✓</button></form></span>
              </li>))}</ul>
          ) : <p className="note" style={{ margin: 0 }}>You&apos;re all caught up.</p>}
        </Card>
        <Card icon="check" title="My tasks" aside={<span className="note">Only you can see these</span>}>
          <form action={addTask} className="row" style={{ gap: 6 }}><Back to="/dashboard" />
            <input className="in" name="text" required maxLength={200} placeholder="Add a task…" aria-label="New task" style={{ flex: '1 1 150px' }} />
            <input className="in" name="due" type="date" aria-label="Due date" style={{ width: 150 }} /><button className="btn sm">Add</button></form>
          {tasks.length ? (
            <ul className="tdl">{tasks.map((t) => { const dd = daysTo(t.due); return (
              <li key={t.id}>
                <form action={toggleTask}><Back to="/dashboard" /><Hidden name="id" value={t.id} /><button className="btn xs o" aria-label={t.done ? `Mark “${t.text}” not done` : `Mark “${t.text}” done`}>{t.done ? '↺' : '✓'}</button></form>
                <span className="grow" style={{ textDecoration: t.done ? 'line-through' : undefined, color: t.done ? 'var(--muted)' : undefined }}>{t.text}</span>
                {t.due && <span className={`chip${!t.done && dd! < 0 ? ' bad' : !t.done && dd === 0 ? ' gold' : ''}`}>{dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : fmtDay(t.due)}</span>}
                <form action={deleteTask}><Back to="/dashboard" /><Hidden name="id" value={t.id} /><button className="btn xs o" aria-label={`Delete “${t.text}”`}>×</button></form>
              </li>); })}</ul>
          ) : <p className="note" style={{ margin: 0 }}>No tasks yet.</p>}
        </Card>
      </div>
      <Card icon="chart" title="Last 8 weeks" aside={<span className="note">{activityLabel}</span>}><Bars rows={weekly(activity)} /></Card>
    </>
  );
}
