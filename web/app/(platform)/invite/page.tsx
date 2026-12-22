import { requireUser } from '@/lib/auth';
import { ROLE_LABEL } from '@/lib/db';
import { activity } from '@/lib/data';
import { refCode, score } from '@/lib/points';
import { fmtDay } from '@/lib/format';
import { Card, PageHeader, Stats, Table } from '@/components/ui';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://dealflo.uk';
export default async function Invite() {
  const me = await requireUser();
  const a = await activity();
  const link = `${SITE}/signup?ref=${refCode(me.id)}`;
  const joined = a.users.filter((u) => u.referredBy === me.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const theirCommits = a.commits.filter((c) => c.type === 'hard' && joined.some((u) => u.id === c.userId));
  return (
    <>
      <PageHeader icon="userplus" title="Invite and earn" sub={me.role === 'advisor' ? 'Send clients your link. When they join, they show up here and you can follow what they invest in.' : 'Share your link. Everyone who joins through it is credited to you, and you earn 50 points each.'} />
      <Card title="Your link"><input className="in" readOnly value={link} aria-label="Your referral link" style={{ width: '100%', fontFamily: 'ui-monospace,monospace' }} />
        <p className="note" style={{ margin: 0 }}>Copy it into an email, WhatsApp or LinkedIn message. People who sign up from it are linked to you automatically.</p></Card>
      <Stats items={[['Joined through you', String(joined.length), 'gold'], ['Of them investing', String(new Set(theirCommits.map((c) => c.userId)).size)], ['Your points', String(score(me, a).points)]]} />
      <Card title="Who joined"><Table head={['Name', 'Role', 'Joined', ...(me.role === 'advisor' || me.role === 'dealmaker' ? ['Rounds committed to'] : [])]} empty="Nobody yet. Share your link to start."
        rows={joined.map((u) => [u.name, ROLE_LABEL[u.role], fmtDay(u.createdAt), ...(me.role === 'advisor' || me.role === 'dealmaker' ? [String(theirCommits.filter((c) => c.userId === u.id).length)] : [])])} /></Card>
    </>
  );
}
