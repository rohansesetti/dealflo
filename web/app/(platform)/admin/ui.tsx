import Link from 'next/link';

const TABS: [string, string][] = [['/admin', 'Overview'], ['/admin/members', 'People and access'], ['/admin/growth', 'Growth'], ['/admin/health', 'Site health'], ['/admin/log', 'Activity log'], ['/admin/messages', 'Message review'], ['/admin/seedlegals', 'SeedLegals'], ['/support', 'Requests']];
export function AdminTabs({ at }: { at: string }) {
  return <nav className="tabs" aria-label="Admin">{TABS.map(([h, l]) => <Link key={h} href={h} aria-current={h === at ? 'page' : undefined}>{l}</Link>)}</nav>;
}

/** Daily columns from zero: one per day, with the first and last date under them. */
export function DayColumns({ days, label, fmt = (n: number) => String(n) }: { days: [string, number][]; label: string; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...days.map((d) => d[1]));
  const total = days.reduce((a, d) => a + d[1], 0);
  const nice = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return (
    <figure className="cols" aria-label={`${label}: ${fmt(total)} in ${days.length} days`}>
      <div className="cols-plot">{days.map(([d, n]) => <span key={d} title={`${nice(d)}: ${fmt(n)}`}><i style={{ height: `${n ? Math.max(4, (n / max) * 100) : 0}%` }} /></span>)}</div>
      <figcaption className="lineax"><span>{nice(days[0]![0])}</span><span>Busiest day: {fmt(max === 1 && !total ? 0 : max)}</span><span>{nice(days.at(-1)![0])}</span></figcaption>
    </figure>
  );
}

/** Each step of a funnel as a bar, with the share of the first step and the drop from the one before. */
export function Funnel({ steps }: { steps: { label: string; n: number }[] }) {
  const top = steps[0]?.n || 0;
  return (
    <ol className="funnel">{steps.map((s, i) => {
      const prev = i ? steps[i - 1]!.n : s.n, share = top ? Math.round((s.n / top) * 100) : 0, kept = prev ? Math.round((s.n / prev) * 100) : 0;
      return <li key={s.label}><span className="fl">{s.label}</span><div className="fb"><i style={{ width: `${share}%` }} /></div><b>{s.n}</b><span className="note">{i === 0 ? '' : top ? `${share}% of sign-ups${i > 1 ? `, ${kept}% from the step before` : ''}` : ''}</span></li>;
    })}</ol>
  );
}

/** Which launch settings are in place. Shows only whether each is set, never the value. */
export function checklist(): { label: string; ok: boolean; need: boolean; how: string }[] {
  const e = process.env;
  return [
    { label: 'Real database', ok: e.DEALFLO_STORE === 'postgres' && !!e.DATABASE_URL, need: true, how: 'DEALFLO_STORE=postgres and DATABASE_URL, then run npm run db:setup once.' },
    { label: 'Email sending', ok: !!e.RESEND_API_KEY, need: true, how: 'RESEND_API_KEY and EMAIL_FROM (a sender on a domain you verified with Resend).' },
    { label: 'Site address', ok: /^https:\/\//.test(e.NEXT_PUBLIC_SITE_URL ?? ''), need: true, how: 'NEXT_PUBLIC_SITE_URL, e.g. https://dealflo.uk. Email links use it.' },
    { label: 'Encryption key', ok: (e.INTEGRATION_KEY ?? '').length >= 32, need: true, how: 'INTEGRATION_KEY: 32+ random characters. Two-step login and accounting connections need it.' },
    { label: 'Message key', ok: (e.MESSAGE_KEY ?? '').length >= 32, need: true, how: 'MESSAGE_KEY: 32+ random characters. Encrypts member messages; without it members can’t send messages. Never change it once set.' },
    { label: 'Scheduled reminders', ok: (e.CRON_SECRET ?? '').length >= 16, need: true, how: 'CRON_SECRET (16+ characters). vercel.json runs the job each morning.' },
    { label: 'Admins named', ok: !!e.ADMIN_EMAILS, need: false, how: 'ADMIN_EMAILS. While it’s empty every team account is an admin.' },
    { label: 'Automatic ID checks', ok: !!e.STRIPE_SECRET_KEY && !!e.STRIPE_WEBHOOK_SECRET, need: false, how: 'STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. Without them the team checks ID on a video call.' },
    { label: 'Xero', ok: !!e.XERO_CLIENT_ID && !!e.XERO_CLIENT_SECRET, need: false, how: 'XERO_CLIENT_ID and XERO_CLIENT_SECRET.' },
    { label: 'QuickBooks', ok: !!e.QBO_CLIENT_ID && !!e.QBO_CLIENT_SECRET, need: false, how: 'QBO_CLIENT_ID and QBO_CLIENT_SECRET.' },
  ];
}
