import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db, READY_AREAS } from '@/lib/db';
import { READY_PASS, readyScore } from '@/lib/domain';
import { Card, Chip, Empty, Meter, PageHeader, Table } from '@/components/ui';

export default async function Ready() {
  const me = await requireUser(['founder']);
  const deals = (await db().list('deals', { founderId: me.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <PageHeader icon="diamond" title="Investor Ready™" sub={`The team scores every company across eight areas, five points each. ${READY_PASS} or more out of 40 earns the Investor Ready™ mark, shown to investors on your deal.`} />
      {!deals.length && <Empty>Create a deal and submit it for review to get scored. <Link href="/my-deals">Go to My deals</Link></Empty>}
      {deals.map((d) => { const s = readyScore(d); return (
        <Card key={d.id} title={d.company} aside={s === null ? <Chip>Waiting for review</Chip> : s >= READY_PASS ? <Chip tone="gold">◆ Investor Ready™ · {s}/40</Chip> : <Chip>{s}/40</Chip>}>
          {s !== null && <Meter value={(s / 40) * 100} gold />}
          {s === null ? <p className="note" style={{ margin: 0 }}>{d.status === 'draft' ? 'Submit the deal for review to be scored.' : 'The team is reviewing it now.'}</p>
            : <Table head={['Area', '#Score', 'What to fix']} rows={[...READY_AREAS].sort((a, b) => (d.readiness?.[a] ?? 0) - (d.readiness?.[b] ?? 0)).map((a) => [a, `${d.readiness?.[a] ?? 0}/5`, d.readinessNotes?.[a] ?? ((d.readiness?.[a] ?? 0) >= 4 ? 'Good' : '—')])} />}
          <Link className="btn sm o" href={`/my-deals/${d.id}`} style={{ alignSelf: 'flex-start' }}>Open the deal</Link>
        </Card>); })}
    </>
  );
}
