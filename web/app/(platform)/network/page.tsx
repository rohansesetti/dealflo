import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { ROLE_LABEL, SELF_SERVE_ROLES, type Role } from '@/lib/db';
import { usersById } from '@/lib/data';
import { initials } from '@/lib/format';
import { Card, Chip, Empty, PageHeader } from '@/components/ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Network({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const role = ([...SELF_SERVE_ROLES, 'irm'] as string[]).includes(String(sp.role)) ? (sp.role as Role) : '';
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const all = [...(await usersById()).values()].filter((u) => !u.suspended && u.id !== me.id);
  const list = all.filter((u) => (!role || u.role === role) && (!q || `${u.name} ${u.org} ${u.bio ?? ''}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 300);
  return (
    <>
      <PageHeader icon="users" title="Members" sub="Everyone on Dealflo. Message anyone directly." />
      <form className="row" role="search"><input className="in" name="q" defaultValue={q} placeholder="Search name or organisation" aria-label="Search members" style={{ flex: '1 1 220px' }} />
        <select className="in" name="role" defaultValue={role} aria-label="Role"><option value="">Everyone</option>{([...SELF_SERVE_ROLES, 'irm'] as Role[]).map((r) => <option key={r} value={r}>{r === 'irm' ? 'Dealflo team' : ROLE_LABEL[r] + 's'}</option>)}</select><button className="btn sm o">Filter</button></form>
      {list.length ? <div className="grid">{list.map((u) => (
        <Card key={u.id}><div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}><span className="chip ink" style={{ width: 40, height: 40, justifyContent: 'center', borderRadius: '50%', flex: '0 0 40px' }}>{initials(u.name)}</span>
          <div className="col" style={{ gap: 2 }}><b>{u.name}</b><span className="note">{u.org || '—'}</span></div></div>
          <div className="row"><Chip tone={u.role === 'irm' ? 'ink' : ''}>{u.role === 'irm' ? 'Dealflo team' : ROLE_LABEL[u.role]}</Chip>{u.role === 'investor' && u.sectors?.slice(0, 2).map((s) => <Chip key={s}>{s}</Chip>)}</div>
          {u.bio && <p className="note" style={{ margin: 0 }}>{u.bio.slice(0, 160)}</p>}
          <Link className="btn sm o" href={`/messages?with=${u.id}`} style={{ alignSelf: 'flex-start' }}>Message</Link></Card>))}</div> : <Empty>No members match.</Empty>}
    </>
  );
}
