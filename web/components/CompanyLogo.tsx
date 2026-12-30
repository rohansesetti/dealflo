import { initials } from '@/lib/format';
import { SAMPLE_LOGOS } from '@/lib/logos';

/** The square company mark on cards and deal pages. The name is always beside it, so it is hidden from screen readers. */
export default function CompanyLogo({ name, large }: { name: string; large?: boolean }) {
  const m = Object.hasOwn(SAMPLE_LOGOS, name) ? SAMPLE_LOGOS[name] : undefined;
  const cls = large ? 'logo lg' : 'logo';
  if (!m) return <span className={cls} aria-hidden="true">{initials(name)}</span>;
  return (
    <span className={cls} aria-hidden="true" style={{ background: m.bg }}>
      <svg viewBox="0 0 48 48" width="100%" height="100%" focusable="false">
        {m.fill && <path d={m.fill} fill={m.ink} fillRule="evenodd" />}
        {m.line && <path d={m.line} fill="none" stroke={m.ink} strokeWidth="3.6" strokeLinecap="round" />}
      </svg>
    </span>
  );
}
