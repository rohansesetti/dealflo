import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { dealStats, READY_PASS, readyScore, visibleTo } from '@/lib/domain';
import { money } from '@/lib/format';
import { STATUS_LABEL, statusTone } from '@/components/DealCard';
import { Chip, Empty, PageHeader, Table } from '@/components/ui';
import { onboarded } from '@/lib/onboarding';

export default async function Companies() {
  const me = await requireUser();
  const [deals, commits] = await Promise.all([db().list('deals'), db().list('commits')]);
  const list = deals.filter((d) => d.status !== 'draft' && visibleTo(d, me)).sort((a, b) => a.company.localeCompare(b.company));
  const canOpen = ['investor', 'irm'].includes(me.role) && onboarded(me);
  return (
    <>
      <PageHeader icon="building" title="Companies" sub="Every company that has raised, or is raising, on Dealflo." />
      {list.length ? <Table head={['Company', 'Sector', 'Stage', 'Status', '#Round', 'Raised so far', 'Investor Ready™']} rows={list.map((d) => { const s = readyScore(d); return [
        canOpen ? <Link key="c" href={`/deals/${d.id}`}><b>{d.company}</b></Link> : <b key="c">{d.company}</b>, d.sector, d.stage, <Chip key="s" tone={statusTone(d.status)}>{STATUS_LABEL[d.status]}</Chip>, money(d.round), money(dealStats(d, commits).hard),
        s === null ? '—' : s >= READY_PASS ? <Chip key="r" tone="gold">◆ {s}/40</Chip> : `${s}/40`]; })} /> : <Empty>No companies yet.</Empty>}
    </>
  );
}
