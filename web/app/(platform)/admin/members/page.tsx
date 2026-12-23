import Link from 'next/link';
import { requireAdmin, isAdmin } from '@/lib/admin';
import { db, ROLE_LABEL, ROLES, type Role, type User } from '@/lib/db';
import { ago, fmtDay } from '@/lib/format';
import { onboarded } from '@/lib/onboarding';
import { Back, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { adminUser } from '../actions';
import { AdminTabs } from '../ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
const FILTERS: [string, string, (u: User) => boolean][] = [
  ['all', 'Everyone', () => true],
  ['unconfirmed', 'Email not confirmed', (u) => !u.emailVerifiedAt],
  ['setup', 'Investors not set up', (u) => u.role === 'investor' && !onboarded(u)],
  ['id', 'Waiting for ID check', (u) => u.kyc?.status === 'pending'],
  ['inactive', 'Not seen in 30 days', (u) => !u.lastLoginAt || Date.now() - new Date(u.lastLoginAt).getTime() > 30 * 86400_000],
  ['team', 'Team', (u) => u.role === 'irm'],
  ['suspended', 'Suspended', (u) => !!u.suspended],
];

export default async function AdminMembers({ searchParams }: { searchParams: SP }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const role = (ROLES as readonly string[]).includes(String(sp.role)) ? (sp.role as Role) : '';
  const f = FILTERS.find(([k]) => k === sp.f) ?? FILTERS[0]!;
  const all = await db().list('users');
  const list = all.filter((u) => f[2](u) && (!role || u.role === role) && (!q || `${u.name} ${u.email} ${u.org} ${u.source ?? ''}`.toLowerCase().includes(q))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const back = `/admin/members`;
  const btn = (u: User, what: string, label: string) => <form action={adminUser}><Back to={back} /><Hidden name="id" value={u.id} /><Hidden name="do" value={what} /><button className="btn xs o">{label}</button></form>;
  return (
    <>
      <PageHeader icon="shield" title="People and access" sub="Every account: email, sign-in and security. Send a reset link, sign someone out, or reset two-step login when someone loses their phone. Roles and relationship managers stay on Members." />
      <AdminTabs at="/admin/members" />
      <Flash sp={sp} />
      <Stats items={[['Accounts', String(all.length)], ['Email confirmed', `${all.length ? Math.round((all.filter((u) => u.emailVerifiedAt).length / all.length) * 100) : 0}%`], ['Two-step login on', String(all.filter((u) => u.totp?.enabledAt).length)], ['Signed in this week', String(all.filter((u) => u.lastLoginAt && Date.now() - new Date(u.lastLoginAt).getTime() < 7 * 86400_000).length)]]} />
      <nav className="tabs" aria-label="Filter">{FILTERS.map(([k, l, fn]) => <Link key={k} href={`/admin/members?f=${k}`} aria-current={f[0] === k ? 'page' : undefined}>{l}<span>{all.filter(fn).length}</span></Link>)}</nav>
      <form className="row" role="search"><input type="hidden" name="f" value={f[0]} /><input className="in" name="q" defaultValue={q} placeholder="Name, email, organisation or source" aria-label="Search" style={{ flex: '1 1 240px' }} />
        <select className="in" name="role" defaultValue={role} aria-label="Role"><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><button className="btn sm o">Search</button></form>
      <Table head={['Member', 'Role', 'Joined', 'Last sign-in', 'Security', 'Access']} empty="Nobody matches." rows={list.slice(0, 300).map((u) => [
        <span key="n"><b>{u.name}</b><br /><span className="note">{u.email}{u.org ? ` · ${u.org}` : ''}{u.source ? ` · came from ${u.source}` : ''}</span></span>,
        <Chip key="r" tone={u.role === 'irm' ? 'ink' : ''}>{u.role === 'irm' ? (isAdmin(u) ? 'Admin' : 'Team') : ROLE_LABEL[u.role]}</Chip>,
        fmtDay(u.createdAt), u.lastLoginAt ? ago(u.lastLoginAt) : <span key="l" className="note">Never</span>,
        <span key="s" className="row" style={{ gap: 4 }}>{u.emailVerifiedAt ? <Chip tone="ok">Email confirmed</Chip> : <Chip tone="gold">Email not confirmed</Chip>}{u.totp?.enabledAt ? <Chip tone="ok">Two-step on</Chip> : u.role === 'irm' ? <Chip tone="bad">No two-step</Chip> : null}{u.suspended && <Chip tone="bad">Suspended</Chip>}</span>,
        u.id === me.id ? <span key="a" className="note">You</span> : <details key="a"><summary className="btn xs o">Manage</summary><div className="col" style={{ gap: 6, marginTop: 8, minWidth: 220 }}>
          {!u.emailVerifiedAt && <div className="row">{btn(u, 'confirm-link', 'Resend confirm-email link')}{btn(u, 'mark-confirmed', 'Mark confirmed')}</div>}
          {btn(u, 'reset-link', 'Email a password reset link')}
          {btn(u, 'sign-out', 'Sign out everywhere')}
          {u.totp && btn(u, 'reset-two-step', 'Reset two-step login')}
          {u.role !== 'irm' && btn(u, u.suspended ? 'restore' : 'suspend', u.suspended ? 'Restore access' : 'Suspend and sign out')}
          <Link className="note" href={`/admin/log?who=${u.id}`}>Their activity log</Link>
        </div></details>])} />
      {list.length > 300 && <p className="note">Showing the newest 300 of {list.length}. Search to narrow it down.</p>}
    </>
  );
}
