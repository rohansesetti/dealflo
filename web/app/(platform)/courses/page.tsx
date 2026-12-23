import { requireUser } from '@/lib/auth';
import { COURSES } from '@/lib/courses';
import { Back, Chip, Flash, Hidden, Meter, PageHeader } from '@/components/ui';
import { toggleLesson } from '../actions';

type SP = Promise<Record<string, string | string[] | undefined>>;
export default async function Courses({ searchParams }: { searchParams: SP }) {
  const me = await requireUser();
  const sp = await searchParams;
  const c = me.course ?? {};
  return (
    <>
      <PageHeader icon="cap" title="Courses" sub="Short, self-paced courses on early-stage investing. Tick each lesson as you finish it." />
      <Flash sp={sp} />
      <div className="grid">{COURSES.map((k) => { const done = c[k.id] ?? [], p = (done.length / k.lessons.length) * 100; return (
        <article key={k.id} className="card col">
          <div className="row between"><Chip tone={p === 100 ? 'ok' : 'gold'}>{p === 100 ? '✓ Completed' : k.level}</Chip>{p === 100 && <a className="btn xs o" href={`/certificate?c=${k.id}`}>Certificate</a>}<span className="note">{done.length}/{k.lessons.length} lessons</span></div>
          <h2 className="s">{k.title}</h2><Meter value={p} />
          <details open={done.length > 0 && p < 100}><summary className="btn sm o" style={{ alignSelf: 'flex-start' }}>{done.length ? (p === 100 ? 'Review' : 'Continue') : 'Start course'}</summary>
            <ol style={{ listStyle: 'none', margin: '10px 0 0', padding: 0 }}>{k.lessons.map(([t, d], i) => (
              <li key={t} style={{ display: 'flex', gap: 10, padding: '8px 0', borderTop: i ? '1px solid var(--line)' : 0 }}>
                <form action={toggleLesson}><Back to="/courses" /><Hidden name="course" value={k.id} /><Hidden name="lesson" value={String(i)} /><button className={`btn xs ${done.includes(i) ? '' : 'o'}`} aria-label={`${done.includes(i) ? 'Untick' : 'Tick'} lesson: ${t}`}>{done.includes(i) ? '✓' : i + 1}</button></form>
                <span><b>{t}</b><br /><span className="note">{d}</span></span></li>))}</ol></details>
        </article>); })}</div>
    </>
  );
}
