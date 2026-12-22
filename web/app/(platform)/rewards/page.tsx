import { requireUser } from '@/lib/auth';
import { ROLE_LABEL, SELF_SERVE_ROLES, type PublicUser, type Role } from '@/lib/db';
import { activity } from '@/lib/data';
import { badges, nextTier, score, tier } from '@/lib/points';
import { Card, Chip, Meter, PageHeader, Stats, Table } from '@/components/ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Rewards({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const a = await activity();
  const mine = score(me, a), nt = nextTier(mine.points);
  const board = (me.role === 'irm' && (SELF_SERVE_ROLES as readonly string[]).includes(String(sp.role)) ? String(sp.role) : me.role === 'irm' ? 'investor' : me.role) as Role;
  const ranked = a.users.filter((u: PublicUser) => u.role === board && !u.suspended).map((u) => ({ u, p: score(u, a).points })).filter((x) => x.p > 0).sort((x, y) => y.p - x.p).slice(0, 20);
  return (
    <>
      <PageHeader icon="award" title="Rewards" sub="Points for what you do on Dealflo: referring members, introductions, investing, learning." />
      {me.role !== 'irm' && <>
        <Stats items={[['Your points', String(mine.points), 'gold'], ['Tier', tier(mine.points)], ['Next tier', nt ? `${nt[0]} at ${nt[1]}` : 'Top tier']]} />
        {nt && <Card title={`${nt[1] - mine.points} points to ${nt[0]}`}><Meter value={(mine.points / nt[1]) * 100} gold /></Card>}
        <div className="split">
          <Card title="How you earned them"><Table head={['For', '#Points']} empty="Nothing yet. Refer a member or make your first move." rows={mine.parts.map(([k, v]) => [k, v])} /></Card>
          <Card title="Badges"><div className="badges">{badges(me, a).map((b) => <div key={b.name} className={b.got ? undefined : 'off'}><b>{b.got ? '◆ ' : ''}{b.name}</b><br /><span className="note">{b.how}</span></div>)}</div></Card>
        </div>
      </>}
      <Card title={`Leaderboard · ${ROLE_LABEL[board]}s`} aside={me.role === 'irm' ? <form className="row"><select className="in" name="role" defaultValue={board} aria-label="Role">{SELF_SERVE_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}s</option>)}</select><button className="btn xs o">Show</button></form> : undefined}>
        <Table head={['#', 'Member', 'Tier', '#Points']} empty="Nobody has points yet." rows={ranked.map((x, i) => [i + 1, x.u.id === me.id ? <b key="n">You</b> : x.u.name, <Chip key="t">{tier(x.p)}</Chip>, x.p])} />
      </Card>
    </>
  );
}
