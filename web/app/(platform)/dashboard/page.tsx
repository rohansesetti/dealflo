import CompanyLogo from '@/components/CompanyLogo';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { onboarded, onboarding } from '@/lib/onboarding';
import { requireUser } from '@/lib/auth';
import { snapshot } from '@/lib/data';
import { dealStats, fitScore, isOpen, readyScore, READY_PASS, reliefRate, todos, trend, visibleTo, type Snap } from '@/lib/domain';
import type { Deal, PublicUser, Role } from '@/lib/db/types';
import { ago, daysTo, fmtDay, gbp, money, today } from '@/lib/format';
import { Back, Card, Flash, Hidden, LineChart, Stats } from '@/components/ui';
import { MeterKey, Ring, RoundMeter } from '@/components/RoundMeter';
import { STATUS_LABEL } from '@/components/DealCard';
import { Icon, iconFor } from '@/components/Icon';
import { addTask, deleteTask, dismissTodo, toggleTask } from '../actions';

const QUICK: Record<Role, [string, string][]> = {
  founder: [['New deal', '/my-deals'], ['Raise calculator', '/calc/raise'], ['Investor Ready™', '/ready'], ['Treasury', '/t/treasury'], ['Cap table', '/t/captable'], ['Messages', '/messages'], ['Support', '/support']],
  investor: [['Browse deals', '/deals'], ['Deal requests', '/requests'], ['Events', '/events'], ['Portfolio', '/portfolio'], ['Returns and relief', '/calc/returns'], ['Saved deals', '/saved']],
  irm: [['Outreach', '/outreach'], ['Pipeline', '/pipeline'], ['Applications', '/team'], ['Matchmaking', '/matching'], ['CRM', '/crm'], ['Reports', '/reports']],
  dealmaker: [['New introduction', '/intros'], ['Earnings calculator', '/calc/earnings'], ['Invite and earn', '/invite'], ['Playbook', '/courses'], ['Messages', '/messages']],
  advisor: [['My clients', '/t/clients'], ['Services', '/t/services'], ['Invoices', '/t/invoices'], ['Messages', '/messages'], ['Support', '/support']],
  partner: [],
  student: [['Courses', '/courses'], ['Deal analyses', '/t/analyses'], ['Mentors', '/t/mentors'], ['Support', '/support']],
};
const SHADES = ['#0A1628', '#24395C', '#4A6188', '#7C8FAF', '#AEBBD0'];
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Next 5 April on or after today, and how far through the tax year we are. */
function taxYearEnd() {
  const t = today(), y = Number(t.slice(0, 4)), end = t.slice(5) <= '04-05' ? `${y}-04-05` : `${y + 1}-04-05`;
  const left = daysTo(end) ?? 0;
  return { end, left, done: Math.max(0, Math.min(1, 1 - left / 365)) };
}
const left = (d: Deal) => { const n = daysTo(d.closes); return n == null ? '' : n < 0 ? 'Closed' : n === 0 ? 'Closes today' : n === 1 ? '1 day left' : `${n} days left`; };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireUser();
  if (me.role === 'partner') redirect('/partner');
  const sp = await searchParams;
  const s = await snapshot(me);
  const now = new Date(), hr = Number(now.toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/London' }));
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const date = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });

  return (
    <>
      <header className="ph dash"><div><h1>{greet}, {me.name.split(' ')[0]}</h1><p>{date}</p></div></header>
      <Flash sp={sp} />
      {me.role === 'investor' ? InvestorHome(s) : me.role === 'founder' ? FounderHome(s) : OtherHome(s)}
      {TodoAndTasks(s)}
    </>
  );
}

function InvestorHome(s: Snap) {
  const me = s.me;
  const mine = s.commits.filter((c) => c.userId === me.id);
  const hard = mine.filter((c) => c.type === 'hard'), soft = mine.filter((c) => c.type === 'soft');
  const byDeal = new Map<string, number>();
  for (const c of hard) byDeal.set(c.dealId, (byDeal.get(c.dealId) ?? 0) + c.amount);
  const holdings = [...byDeal].map(([id, amount]) => ({ d: s.deals.find((x) => x.id === id), amount })).filter((h): h is { d: Deal; amount: number } => !!h.d).sort((a, b) => b.amount - a.amount);
  const total = holdings.reduce((a, h) => a + h.amount, 0), softTotal = soft.reduce((a, c) => a + c.amount, 0);
  const relief = holdings.reduce((a, h) => a + reliefRate(h.d) * h.amount, 0);
  const ty = taxYearEnd();
  const backed = new Set(mine.map((c) => c.dealId));
  const matched = s.deals.filter((d) => isOpen(d) && visibleTo(d, me) && !backed.has(d.id))
    .map((d) => ({ d, fit: fitScore(me as PublicUser, d), st: dealStats(d, s.commits) }))
    .sort((a, b) => b.fit.score - a.fit.score || (a.d.closes || '9').localeCompare(b.d.closes || '9')).slice(0, 5);
  const alerts = s.alerts?.length ?? 0;

  const setup = onboarded(me) ? null : onboarding(me);
  return (
    <>
      {setup && (
        <section className="card col" aria-label="Get set up">
          <div className="row between"><h2 className="s">Get set up to invest</h2><span className="note">{setup.steps.filter((x) => x.done).length} of 4 done</span></div>
          <ol className="funnel" style={{ gap: 6 }}>{setup.steps.map((x) => <li key={x.key} style={{ gridTemplateColumns: '18px 1fr' }}><span aria-hidden="true" style={{ color: x.done ? 'var(--up)' : 'var(--faint)' }}>{x.done ? '✓' : '○'}</span><span style={{ color: x.done ? 'var(--muted)' : 'var(--ink)' }}>{x.label}</span></li>)}</ol>
          <Link className="btn g" href="/onboarding" style={{ alignSelf: 'flex-start' }}>{setup.steps.some((x) => x.done) ? 'Carry on' : 'Start'}</Link>
        </section>
      )}
      <section className="band" aria-label="Your investments">
        {holdings.length ? (
          <p className="lede">You&apos;ve backed {plural(holdings.length, 'company', 'companies')} with {gbp(total)}.{softTotal > 0 && <em> Another {gbp(softTotal)} is soft-circled.</em>}</p>
        ) : (
          <p className="lede">You haven&apos;t backed a company yet.<em> {matched.length ? `${plural(matched.length, 'live deal')} ${matched.length === 1 ? 'fits' : 'fit'} what you told us.` : 'New deals appear here as soon as they pass review.'}</em></p>
        )}
        {holdings.length > 0 && (
          <>
            <div className="hold">{holdings.map((h, i) => <Link key={h.d.id} href={`/deals/${h.d.id}`} style={{ flex: `${h.amount} 1 0`, background: SHADES[i % SHADES.length] }} title={`${h.d.company}: ${gbp(h.amount)}`}>{h.amount / total > 0.14 ? h.d.company : ''}</Link>)}</div>
            <div className="holdk">{holdings.map((h, i) => <span key={h.d.id}><i style={{ background: SHADES[i % SHADES.length] }} />{h.d.company} <b>{gbp(h.amount)}</b></span>)}</div>
          </>
        )}
        <div className="facts">
          <div><span>Estimated tax relief</span><b>{gbp(relief)}</b><small>{relief ? <>On your SEIS and EIS commitments. <Link href="/relief">Claim checklist</Link></> : 'SEIS gives back up to 50% of what you invest, EIS up to 30%.'}</small></div>
          <div><span>Tax year ends</span><b>{plural(ty.left, 'day')}</b><small>{fmtDay(ty.end)}. Invest before then to claim against this year.</small><div className="clock" aria-hidden="true"><i style={{ width: `${ty.done * 100}%` }} /></div></div>
          <div><span>New for you</span><b>{alerts}</b><small>{alerts ? <><Link href="/requests">{plural(alerts, 'deal')}</Link> matched your requests.</> : <>Tell us what you&apos;re looking for in <Link href="/requests">Deal requests</Link>.</>}</small></div>
        </div>
      </section>

      <section className="band" aria-labelledby="matched">
        <div className="bandh"><h2 className="h2" id="matched">Matched to you</h2><p>From the sectors, stages and ticket size in your profile. <Link href="/deals">All deals</Link></p></div>
        {matched.length ? (
          <div className="matches">
            {matched.map(({ d, fit, st }) => (
              <article key={d.id} className="mrow">
                <CompanyLogo name={d.company} />
                <div style={{ minWidth: 0 }}>
                  <h3><Link className="stretch" href={`/deals/${d.id}`}>{d.company}</Link></h3>
                  <p>{d.tagline}</p>
                  <span className="why">{fit.why.length ? `Fits your ${fit.why.map((w) => (w === 'ticket fits' ? 'ticket size' : w)).join(', ')}` : `${d.sector}, ${d.stage}`}{d.relief !== 'None' && <span className="chip gold" style={{ marginLeft: 8 }}>{d.relief}</span>}</span>
                </div>
                <div className="col" style={{ gap: 6 }}>
                  <RoundMeter hard={st.hard} soft={st.soft} round={st.round} minClose={d.minClose} />
                  <span className="note">{money(st.hard + st.soft)} of {money(st.round)}</span>
                </div>
                <div className="end"><b>{d.minTicket ? money(d.minTicket) : '—'}</b>minimum<span style={{ color: (daysTo(d.closes) ?? 99) <= 14 ? 'var(--down)' : undefined }}>{left(d)}</span></div>
              </article>
            ))}
          </div>
        ) : <div className="empty">No open deals match yet. <Link href="/requests">Tell us what you&apos;re looking for</Link> and we&apos;ll alert you.</div>}
      </section>
    </>
  );
}

function FounderHome(s: Snap) {
  const me = s.me;
  const mine = s.deals.filter((d) => d.founderId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const d = mine.find(isOpen) ?? mine[0];
  if (!d) return (
    <section className="raise">
      <p className="big">Start your raise</p>
      <p className="sub">Add your company and round. The team reviews it, scores it for Investor Ready™ and writes the memo investors read.</p>
      <Link className="btn g" href="/my-deals" style={{ alignSelf: 'flex-start' }}>Add your deal</Link>
    </section>
  );
  const st = dealStats(d, s.commits);
  const pctHard = st.round ? (st.hard / st.round) * 100 : 0;
  const nextPct = [25, 50, 75, 100].find((p) => p > pctHard);
  let next = '';
  if (d.minClose > 0 && st.hard < d.minClose) next = `${gbp(d.minClose - st.hard)} more reaches your minimum close of ${gbp(d.minClose)}. Until then no investor money moves.`;
  else if (nextPct) next = `${gbp(Math.ceil((st.round * nextPct) / 100 - st.hard))} more takes you to ${nextPct}% of the round.`;
  else next = 'Fully committed. Time to close the round.';

  const views = s.views.filter((v) => v.dealId === d.id);
  const steps: [string, number][] = [
    ['Viewed', views.length], ['Signed NDA', s.ndas.filter((n) => n.dealId === d.id).length], ['Opened data room', views.filter((v) => v.docs.length > 0).length],
    ['Soft-circled', s.commits.filter((c) => c.dealId === d.id && c.type === 'soft').length], ['Committed', s.commits.filter((c) => c.dealId === d.id && c.type === 'hard').length],
  ];
  const top = Math.max(1, ...steps.map((x) => x[1]));
  const score = readyScore(d);
  const weak = Object.entries(d.readiness ?? {}).sort((a, b) => a[1] - b[1]).slice(0, 2);
  const ids = new Set(mine.map((x) => x.id));
  const feed = [
    ...s.ndas.filter((n) => ids.has(n.dealId)).map((n) => ({ at: n.createdAt, text: 'An investor signed the NDA', deal: n.dealId })),
    ...s.commits.filter((c) => ids.has(c.dealId)).map((c) => ({ at: c.createdAt, text: c.type === 'hard' ? `${gbp(c.amount)} committed` : `${gbp(c.amount)} soft-circled`, deal: c.dealId })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const daysLeft = daysTo(d.closes);

  return (
    <>
      <section className="raise" aria-label={`${d.company} raise`}>
        <p className="big">{gbp(st.hard)} <span>of {gbp(st.round)}</span></p>
        <p className="sub">Committed to {d.company}{st.soft > 0 ? `, plus ${gbp(st.soft)} soft-circled` : ''}. {STATUS_LABEL[d.status]}{d.closes ? `, closes ${fmtDay(d.closes)}${daysLeft != null && daysLeft >= 0 ? ` (${plural(daysLeft, 'day')} left)` : ''}` : ''}.</p>
        <RoundMeter hard={st.hard} soft={st.soft} round={st.round} minClose={d.minClose} size="lg" scale />
        <MeterKey min={d.minClose > 0} />
        <div className="next"><Icon name="target" size={18} />{next}</div>
      </section>
      <div className="split">
        <Card title="Investor funnel" aside={<Link className="btn xs o" href={`/my-deals/${d.id}`}>See investors</Link>}>
          <ol className="funnel">
            {steps.map(([label, n], i) => (
              <li key={label}><span>{label}</span><div>{n > 0 && <i style={{ width: `${(n / top) * 100}%` }} />}</div>
                <b>{n}{i > 0 && steps[i - 1]![1] > 0 && <small>{Math.round((n / steps[i - 1]![1]) * 100)}%</small>}</b></li>
            ))}
          </ol>
          <p className="note" style={{ margin: 0 }}>Each step counts investors, and the small figure is how many made it from the step before.</p>
        </Card>
        <div className="col" style={{ gap: 24 }}>
          <Card title="Investor Ready™">
            {score == null ? <p className="note" style={{ margin: 0 }}>The team hasn&apos;t scored {d.company} yet. <Link href="/ready">See what they check</Link></p> : (
              <div className="ringw"><Ring value={score} max={40} sub="of 40" />
                <div className="col" style={{ gap: 6 }}>
                  <b>{score >= READY_PASS ? 'Investor Ready. Your deal can go in front of investors.' : `${READY_PASS - score} points to Investor Ready.`}</b>
                  {weak.length > 0 && <span className="note">Weakest: {weak.map(([a, n]) => `${a} ${n}/5`).join(', ')}</span>}
                  <Link href="/ready">Improve your score</Link>
                </div></div>
            )}
          </Card>
          <Card title="Latest on your raise">
            {feed.length ? <ul className="tdl">{feed.map((f, i) => <li key={i}><span className="tdd" aria-hidden="true" style={{ background: 'var(--gold)' }} /><span className="grow">{f.text}</span><span className="note">{ago(f.at)}</span></li>)}</ul>
              : <p className="note" style={{ margin: 0 }}>Nothing yet. Share your deal page with your network to get the first investors in.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}

function OtherHome(s: Snap) {
  const me = s.me;
  let stats: [string, string, ('ok' | 'bad' | 'gold' | '')?, string?][] = [];
  let activity: { createdAt: string }[] = [];
  let activityLabel = 'Tasks you added';
  if (me.role === 'irm') {
    const due = s.touch.filter((t) => t.irmId === me.id && !t.done && t.next && (daysTo(t.next) ?? 1) <= 0).length;
    stats = [['Investors in my book', String(s.users.filter((u) => u.irmId === me.id).length)], ['Follow-ups due', String(due), due ? 'bad' : ''], ['In review', String(s.deals.filter((d) => d.status === 'review').length)], ['New applications', String(s.applicationsNew), s.applicationsNew ? 'gold' : '']];
    activity = s.touch.filter((t) => t.irmId === me.id); activityLabel = 'Touchpoints you logged';
  } else if (me.role === 'dealmaker') {
    const mine = s.intros.filter((i) => i.userId === me.id);
    stats = [['Introductions', String(mine.length)], ['In progress', String(mine.filter((i) => ['Reviewing', 'Listed', 'Raising'].includes(i.status)).length)], ['Earned', money(mine.reduce((a, i) => a + (i.commission ?? 0), 0)), 'ok'], ['Paid', money(mine.filter((i) => i.paid).reduce((a, i) => a + (i.commission ?? 0), 0))]];
    activity = mine; activityLabel = 'Introductions you made';
  } else if (me.role === 'student') {
    const c = me.course ?? {};
    stats = [['Courses started', String(Object.keys(c).length)], ['Lessons done', String(Object.values(c).reduce((a, l) => a + l.length, 0))]];
  }
  if (!activity.length && activityLabel === 'Tasks you added') activity = s.tasks;
  const series = trend(activity);
  const change = series[series.length - 1]![1] - series[Math.max(0, series.length - 5)]![1];
  const total = series[series.length - 1]![1];
  return (
    <>
      {(activity.length > 0 || stats.length > 0) && (
        <section className="hero" aria-label={activityLabel}>
          <span className="hl">{activityLabel}</span>
          <span className="hv">{total.toLocaleString('en-GB')}</span>
          <span className={`hd${change > 0 ? ' up' : ''}`}>{change > 0 ? `${change} in the last 4 weeks` : 'None in the last 4 weeks'}</span>
          <LineChart points={series} label={`${activityLabel} over the last 12 weeks`} />
        </section>
      )}
      <nav className="qas" aria-label="Quick actions">{QUICK[me.role].map(([l, h]) => <Link key={h} className="qa" href={h}><span className="ic"><Icon name={iconFor(h)} size={17} /></span>{l}</Link>)}</nav>
      {stats.length > 0 && <Stats items={stats} />}
    </>
  );
}

function TodoAndTasks(s: Snap) {
  const list = todos(s);
  const tasks = [...s.tasks].sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9'));
  return (
    <div className="split">
      <Card title={list.length ? `To do (${list.length})` : 'To do'} aside={<span className="note">From your activity</span>}>
        {list.length ? (
          <ul className="tdl">{list.slice(0, 10).map((t) => (
            <li key={t.id} className={t.tone}><span className="tdd" aria-hidden="true" />
              <span className="grow"><b>{t.text}</b>{t.sub && <span className="note">{t.sub}</span>}</span>
              <span className="row" style={{ flexWrap: 'nowrap', gap: 6 }}><Link className="btn xs" href={t.href}>Open</Link>
                <form action={dismissTodo}><Back to="/dashboard" /><Hidden name="todo" value={t.id} /><button className="btn xs o" aria-label={`Dismiss: ${t.text}`}>✓</button></form></span>
            </li>))}</ul>
        ) : <p className="note" style={{ margin: 0 }}>You&apos;re all caught up.</p>}
      </Card>
      <Card title="My tasks" aside={<span className="note">Only you can see these</span>}>
        <form action={addTask} className="row" style={{ gap: 6 }}><Back to="/dashboard" />
          <input className="in" name="text" required maxLength={200} placeholder="Add a task" aria-label="New task" style={{ flex: '1 1 150px' }} />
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
  );
}
