import { requireUser } from '@/lib/auth';
import { buildReport, REPORTS, type ReportType } from '@/lib/reports';
import { gbp } from '@/lib/format';
import { Bars, Card, PageHeader, Table } from '@/components/ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Reports({ searchParams }: { searchParams: SP }) {
  await requireUser(['irm']);
  const sp = await searchParams;
  const type = (Object.keys(REPORTS) as ReportType[]).includes(sp.type as ReportType) ? (sp.type as ReportType) : 'activity';
  const months = [3, 6, 12].includes(Number(sp.months)) ? Number(sp.months) : 6;
  const { head, rows } = await buildReport(type, months);
  const show = (h: string, v: string | number) => (h.startsWith('£') ? gbp(Number(v)) : h.startsWith('%') ? `${v}%` : String(v));
  return (
    <>
      <PageHeader icon="chart" title="Reports" sub="Build a report, then download it for a spreadsheet or board pack."><a className="btn o" href={`/api/reports?type=${type}&months=${months}`}>Download CSV</a></PageHeader>
      <form className="row">
        <label className="f">Report<select name="type" defaultValue={type}>{Object.entries(REPORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="f">Period<select name="months" defaultValue={String(months)}>{[3, 6, 12].map((n) => <option key={n} value={n}>Last {n} months</option>)}</select></label>
        <button className="btn sm o" style={{ alignSelf: 'flex-end' }}>Show</button>
      </form>
      {type === 'activity' && <Card title="Committed per month"><Bars rows={rows.map((r) => [String(r[0]), Number(r[5])])} fmt={(v) => gbp(v)} /></Card>}
      <Table head={head.map((h) => (h.startsWith('£') || h.startsWith('%') ? '#' + h.slice(1) : h))} rows={rows.map((r) => r.map((v, i) => show(head[i]!, v)))} empty="Nothing in this period." />
    </>
  );
}
