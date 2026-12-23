import { requireUser } from '@/lib/auth';
import { ROLE_LABEL, SELF_SERVE_ROLES, type Role } from '@/lib/db';
import { usersById } from '@/lib/data';
import { fmtDay } from '@/lib/format';
import { Back, Chip, Flash, Hidden, PageHeader, Stats, Table } from '@/components/ui';
import { manageUser, verifyIdentity } from '../actions';
import { onboarded, onboarding } from '@/lib/onboarding';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Users({ searchParams }: { searchParams: SP }) {
  const me = await requireUser(['irm']);
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const role = ([...SELF_SERVE_ROLES, 'irm'] as string[]).includes(String(sp.role)) ? (sp.role as Role) : '';
  const all = [...(await usersById()).values()];
  const team = all.filter((u) => u.role === 'irm');
  const list = all.filter((u) => (!role || u.role === role) && (!q || `${u.name} ${u.email} ${u.org}`.toLowerCase().includes(q))).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 300);
  const back = '/users';
  return (
    <>
      <PageHeader icon="users" title="Members" sub="Every account: change roles, assign relationship managers, suspend access." />
      <Flash sp={sp} />
      <Stats items={[['Members', String(all.length)], ...SELF_SERVE_ROLES.map((r) => [ROLE_LABEL[r] + 's', String(all.filter((u) => u.role === r).length)] as [string, string]), ['Suspended', String(all.filter((u) => u.suspended).length), 'bad']]} />
      <form className="row" role="search"><input className="in" name="q" defaultValue={q} placeholder="Search name, email, organisation" aria-label="Search members" style={{ flex: '1 1 240px' }} />
        <select className="in" name="role" defaultValue={role} aria-label="Role"><option value="">All roles</option>{([...SELF_SERVE_ROLES, 'irm'] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><button className="btn sm o">Filter</button></form>
      <Table head={['Member', 'Role', 'Joined', 'Status', 'Manage']} rows={list.map((u) => [
        <span key="n"><b>{u.name}</b><br /><span className="note">{u.email}{u.org ? ` · ${u.org}` : ''}</span></span>,
        <Chip key="r" tone={u.role === 'irm' ? 'ink' : ''}>{ROLE_LABEL[u.role]}</Chip>, fmtDay(u.createdAt),
        u.suspended ? <Chip key="s" tone="bad">Suspended</Chip> : u.role === 'investor' ? (onboarded(u) ? <Chip key="s" tone="ok">Set up: {u.investorCategory}</Chip> : <span key="s" className="col" style={{ gap: 4 }}><Chip tone="gold">{onboarding(u).steps.filter((x) => x.done).length} of 4 steps</Chip>{u.kyc?.status === 'pending' && <span className="note">ID check {u.kyc.provider === 'manual' ? 'to book' : 'in progress'}</span>}</span>) : <Chip key="s" tone="ok">Active</Chip>,
        u.id === me.id || u.role === 'irm' ? <span key="m" className="note">{u.id === me.id ? 'You' : 'Team (TEAM_EMAILS)'}</span> : <details key="m"><summary className="btn xs o">Manage</summary><div className="col" style={{ gap: 8, marginTop: 8, minWidth: 240 }}>
          <form action={manageUser} className="row"><Back to={back} /><Hidden name="id" value={u.id} /><Hidden name="do" value="role" /><select className="in" name="role" defaultValue={u.role} aria-label="Role">{SELF_SERVE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><button className="btn xs o">Change role</button></form>
          {u.role === 'investor' && <form action={manageUser} className="row"><Back to={back} /><Hidden name="id" value={u.id} /><Hidden name="do" value="irm" /><select className="in" name="irmId" defaultValue={u.irmId ?? ''} aria-label="Relationship manager"><option value="">No relationship manager</option>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select><button className="btn xs o">Assign</button></form>}
          {u.role === 'investor' && u.kyc?.status !== 'verified' && <form action={verifyIdentity} className="row"><Back to={back} /><Hidden name="userId" value={u.id} /><input className="in" name="note" maxLength={200} placeholder="How you checked (e.g. passport on video call)" aria-label="ID check note" style={{ flex: '1 1 160px' }} /><button name="result" value="verified" className="btn xs">ID verified</button><button name="result" value="failed" className="btn xs o">Not verified</button></form>}
          <form action={manageUser}><Back to={back} /><Hidden name="id" value={u.id} /><Hidden name="do" value={u.suspended ? 'restore' : 'suspend'} /><button className="btn xs o">{u.suspended ? 'Restore access' : 'Suspend and sign out'}</button></form>
        </div></details>])} />
    </>
  );
}
