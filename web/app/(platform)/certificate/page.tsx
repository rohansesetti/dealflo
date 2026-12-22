import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { COURSES } from '@/lib/courses';
import { fmtDay, today } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Certificate({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const k = COURSES.find((c) => c.id === sp.c);
  const done = k ? (me.course?.[k.id] ?? []).length === k.lessons.length : false;
  if (!k || !done) return (<><PageHeader icon="award" title="Certificate" /><div className="card col"><b>Finish every lesson in the course to get its certificate.</b><Link className="btn sm o" href="/courses" style={{ alignSelf: 'flex-start' }}>Back to courses</Link></div></>);
  return (
    <>
      <PageHeader icon="award" title="Certificate of completion" sub="Use your browser's Print and choose Save as PDF to keep a copy." />
      <Card className="memo"><div className="col" style={{ alignItems: 'center', textAlign: 'center', padding: '28px 12px', gap: 10 }}>
        <span className="k">Dealflo</span><h2 style={{ fontSize: 30, margin: 0 }}>{me.name}</h2><p className="note" style={{ whiteSpace: 'normal' }}>has completed the course</p>
        <h2 style={{ margin: 0 }}>{k.title}</h2><p className="note" style={{ whiteSpace: 'normal' }}>{k.lessons.length} lessons · {fmtDay(today())}</p></div></Card>
    </>
  );
}
