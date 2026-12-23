import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { db } from '@/lib/db';
import { ago, gbp } from '@/lib/format';
import { daysBack } from '@/lib/stats';
import { isOpenTicket, overdue, ticketStatus } from '@/lib/tickets';
import { onboarded } from '@/lib/onboarding';
import { Card, Chip, Flash, PageHeader, Stats } from '@/components/ui';
import { AdminTabs, DayColumns, checklist } from './ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function AdminHome({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const d = db();
  const [users, deals, commits, tickets, errors, outbox, audit, syndicates] = await Promise.all([d.list('users'), d.list('deals'), d.list('commits'), d.list('tickets'), d.list('errors', { resolved: false }), d.list('outbox'), d.list('audit'), d.list('syndicates')]);
  const now = Date.now(), week = new Date(now - 7 * 86400_000).toISOString();
  const days = daysBack(30);
  const byDay = new Map(days.map((x) => [x, 0]));
  for (const u of users) { const k = u.createdAt.slice(0, 10); if (byDay.has(k)) byDay.set(k, byDay.get(k)! + 1); }
  const open = tickets.filter(isOpenTicket);
  const hard = commits.filter((c) => c.type === 'hard').reduce((a, c) => a + c.amount, 0), soft = commits.filter((c) => c.type === 'soft').reduce((a, c) => a + c.amount, 0);
  const failed = outbox.filter((m) => m.status === 'failed' && m.createdAt >= week).length;
  const checks = checklist(), missing = checks.filter((c) => c.need && !c.ok);
  const nm = new Map(users.map((u) => [u.id, u.name]));
  // What needs someone today, most urgent first.
  const todo: [string, string, 'bad' | 'gold' | ''][] = [];
  const late = open.filter((t) => overdue(t, now)).length, fresh = open.filter((t) => ticketStatus(t) === 'New' && !t.assignee).length;
  if (late) todo.push([`${late} request${late > 1 ? 's' : ''} past the reply-by time`, '/support?v=todo', 'bad']);
  if (errors.length) todo.push([`${errors.length} site error${errors.length > 1 ? 's' : ''} to look at`, '/admin/health', 'bad']);
  if (failed) todo.push([`${failed} email${failed > 1 ? 's' : ''} failed to send this week`, '/admin/health#email', 'bad']);
  if (fresh) todo.push([`${fresh} request${fresh > 1 ? 's' : ''} nobody has picked up`, '/support?v=unassigned', 'gold']);
  const idWait = users.filter((u) => u.role === 'investor' && u.kyc?.status === 'pending' && u.kyc.provider === 'manual').length;
  if (idWait) todo.push([`${idWait} investor${idWait > 1 ? 's' : ''} waiting for an ID call`, '/users?role=investor', 'gold']);
  const review = deals.filter((x) => x.status === 'review').length;
  if (review) todo.push([`${review} deal${review > 1 ? 's' : ''} waiting for review`, '/my-deals', 'gold']);
  const synd = syndicates.filter((s) => s.status === 'Pending').length;
  if (synd) todo.push([`${synd} syndicate${synd > 1 ? 's' : ''} to approve`, '/syndicates', 'gold']);
  const team = users.filter((u) => u.role === 'irm');
  const no2 = team.filter((u) => !u.totp?.enabledAt).length;
  if (no2) todo.push([`${no2} team account${no2 > 1 ? 's' : ''} without two-step login`, '/admin/members?f=team', '']);
  return (
    <>
      <PageHeader icon="gauge" title="Admin" sub="How Dealflo is doing today, and what needs someone." />
      <AdminTabs at="/admin" />
      <Flash sp={sp} />
      {missing.length > 0 && <Card title="Before launch" aside={<Link className="btn xs o" href="/admin/health#settings">All settings</Link>}>
        <p className="note" style={{ margin: 0 }}>{missing.length} setting{missing.length > 1 ? 's' : ''} still to add on the server. Your developer adds these in the hosting dashboard.</p>
        <ul className="checks">{missing.map((c) => <li key={c.label}><b>{c.label}</b><span className="note">{c.how}</span></li>)}</ul>
      </Card>}
      <Stats items={[
        ['Members', <>{users.length}<small className="delta"> +{users.filter((u) => u.createdAt >= week).length} this week</small></>],
        ['Ready to invest', String(users.filter((u) => u.role === 'investor' && onboarded(u)).length)],
        ['Live deals', String(deals.filter((x) => x.status === 'live' || x.status === 'closing').length)],
        ['Committed', gbp(hard), 'gold'],
        ['Open requests', String(open.length), late ? 'bad' : ''],
      ]} />
      <div className="split">
        <Card title="New members, last 30 days" aside={<Link className="btn xs o" href="/admin/growth">Growth</Link>}><DayColumns days={[...byDay]} label="New members per day" /></Card>
        <Card title="Needs someone">{todo.length ? <ul className="todo-list">{todo.map(([t, h, tone]) => <li key={t}><Link href={h}><span className={`dot ${tone}`} aria-hidden="true" />{t}</Link></li>)}</ul> : <p className="note" style={{ margin: 0 }}>Nothing waiting. Good.</p>}</Card>
      </div>
      <div className="split">
        <Card title="Money in rounds"><div className="kv">
          <div><span>Committed (signed)</span><b>{gbp(hard)}</b></div>
          <div><span>Soft-circled</span><b>{gbp(soft)}</b></div>
          <div><span>Committed this week</span><b>{gbp(commits.filter((c) => c.type === 'hard' && c.createdAt >= week).reduce((a, c) => a + c.amount, 0))}</b></div>
          <div><span>Investors who have committed</span><b>{new Set(commits.filter((c) => c.type === 'hard').map((c) => c.userId)).size}</b></div>
        </div></Card>
        <Card title="Latest activity" aside={<Link className="btn xs o" href="/admin/log">Everything</Link>}>
          {audit.length ? <ul className="feedlist">{audit.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8).map((a) => <li key={a.id}><b>{nm.get(a.by) ?? 'Someone'}</b> {a.action.toLowerCase()}{a.target && nm.get(a.target) && a.target !== a.by ? <>: {nm.get(a.target)}</> : null}<span className="note"> · {ago(a.at)}</span></li>)}</ul> : <p className="note" style={{ margin: 0 }}>Nothing yet.</p>}
        </Card>
      </div>
      <p className="note">Members by role: {(['investor', 'founder', 'partner', 'dealmaker', 'advisor', 'student', 'irm'] as const).map((r) => `${users.filter((u) => u.role === r).length} ${r === 'irm' ? 'team' : r + 's'}`).join(', ')}. <Chip tone={missing.length ? 'gold' : 'ok'}>{missing.length ? 'Not launch-ready' : 'Settings in place'}</Chip></p>
    </>
  );
}
