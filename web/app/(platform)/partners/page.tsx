import { publicUser, requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { fmtDay, gbp } from '@/lib/format';
import { Back, Card, Chip, Empty, Flash, Hidden, PageHeader } from '@/components/ui';
import { addPartnerFee, markPartnerFeePaid } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Partners({ searchParams }: { searchParams: SP }) {
  await requireUser(['irm']);
  const sp = await searchParams;
  const [users, fees] = await Promise.all([db().list('users'), db().list('partnerFees')]);
  const firms = users.filter((u) => u.role === 'partner').map(publicUser).sort((a, b) => (a.org || a.name).localeCompare(b.org || b.name));
  return (
    <>
      <PageHeader icon="building" title="Partner firms" sub="Accountants, R&D firms, planners and others who introduce clients. Record what you owe them here; they see it in their portal." />
      <Flash sp={sp} />
      {firms.length ? firms.map((f) => {
        const clients = users.filter((u) => u.partnerId === f.id), mine = fees.filter((x) => x.partnerId === f.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        const due = mine.filter((x) => x.status === 'Due').reduce((a, x) => a + x.amount, 0);
        return (
          <Card key={f.id} title={f.org || f.name} aside={<span className="row"><Chip tone="gold">{f.partnerType ?? 'Other'}</Chip>{due > 0 && <Chip tone="bad">{gbp(due)} due</Chip>}</span>}>
            <p className="note" style={{ margin: 0 }}>{f.name}, {f.email}. Joined {fmtDay(f.createdAt)}. Page: /p/{f.partnerSlug}. {clients.length} clients joined, {clients.filter((c) => c.sharePartner).length} sharing.</p>
            {mine.length > 0 && <ul className="tdl">{mine.map((x) => <li key={x.id}><span className="grow"><b>{x.text}</b><span className="note">{fmtDay(x.createdAt)}</span></span><b>{gbp(x.amount)}</b>{x.status === 'Paid' ? <Chip tone="ok">Paid</Chip> : <form action={markPartnerFeePaid}><Back to="/partners" /><Hidden name="id" value={x.id} /><button className="btn xs o">Mark paid</button></form>}</li>)}</ul>}
            <form action={addPartnerFee} className="row" style={{ gap: 6 }}><Back to="/partners" /><Hidden name="partnerId" value={f.id} />
              <input className="in" name="text" required maxLength={160} placeholder="What it's for, e.g. Readiness package: Acme Ltd" aria-label="What the fee is for" style={{ flex: '1 1 260px' }} />
              <input className="in" name="amount" type="number" min={1} required placeholder="£" aria-label="Amount" style={{ width: 120 }} /><button className="btn sm">Add fee</button></form>
          </Card>
        );
      }) : <Empty>No partner firms yet. Firms sign up at /signup and choose “We’re a partner firm”.</Empty>}
    </>
  );
}
