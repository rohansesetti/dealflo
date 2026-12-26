import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { db } from '@/lib/db';
import { PageHeader, Table } from '@/components/ui';
import { AdminTabs } from '../ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function AdminLog({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const who = typeof sp.who === 'string' && /^[\w-]{1,80}$/.test(sp.who) ? sp.who : '';
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 60).toLowerCase() : '';
  const [rows, users] = await Promise.all([db().list('audit'), db().list('users')]);
  const nm = new Map(users.map((u) => [u.id, u.name]));
  const list = rows.filter((r) => (!who || r.by === who || r.target === who) && (!q || `${r.action} ${r.detail ?? ''} ${nm.get(r.by) ?? ''}`.toLowerCase().includes(q))).sort((a, b) => b.at.localeCompare(a.at));
  const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  return (
    <>
      <PageHeader icon="list" title="Activity log" sub="Who did what: team sign-ins, member access changes, ID checks, request updates and site settings. Entries can’t be edited." />
      <AdminTabs at="/admin/log" />
      <form className="row" role="search">{who && <input type="hidden" name="who" value={who} />}<input className="in" name="q" defaultValue={q} placeholder="Search actions or people" aria-label="Search the log" style={{ flex: '1 1 240px' }} /><button className="btn sm o">Search</button>{who && <Link className="btn sm o" href="/admin/log">Show everyone ({nm.get(who) ?? 'one person'} now)</Link>}</form>
      <Table head={['When', 'Who', 'What', 'About', 'Detail']} empty="Nothing logged yet." rows={list.slice(0, 500).map((r) => [when(r.at), nm.get(r.by) ?? 'Someone', r.action, r.target ? (r.target.includes('~') ? r.target.split('~').map((x) => nm.get(x) ?? 'a member').join(' and ') : nm.get(r.target) ?? (r.target.length > 30 ? 'A request' : r.target)) : '—', <span key="d" className="note">{r.detail ?? ''}</span>])} />
    </>
  );
}
