// Display helpers. Pure functions, safe on server and client.

export const money = (n: number): string => {
  const v = Math.abs(+n || 0);
  const s = v >= 1e6 ? `£${+(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}m` : v >= 1e3 ? `£${+(v / 1e3).toFixed(v >= 1e5 ? 0 : 1)}k` : `£${Math.round(v)}`;
  return (n < 0 ? '−' : '') + s;
};
export const gbp = (n: number): string => '£' + (+n || 0).toLocaleString('en-GB', { maximumFractionDigits: 0 });
export const pct = (n: number, dp = 1): string => `${(+n || 0).toFixed(dp)}%`;
export const fmtDay = (iso?: string): string => (iso ? new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
export const ago = (iso?: string, now = Date.now()): string => {
  if (!iso) return '—';
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDay(iso);
};
export const today = (): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
export const daysTo = (day?: string): number | null => (day ? Math.ceil((new Date(day + 'T12:00:00Z').getTime() - new Date(today() + 'T12:00:00Z').getTime()) / 86_400_000) : null);
export const addDays = (day: string, n: number): string => {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** UK tax year label for a date, e.g. "2026/27" (the year starts on 6 April). */
export const taxYear = (iso: string): string => {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const start = Date.UTC(y, 3, 6);
  return d.getTime() >= start ? `${y}/${String(y + 1).slice(2)}` : `${y - 1}/${String(y).slice(2)}`;
};
export const initials = (s: string): string => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
export const nowYear = (): string => taxYear(new Date().toISOString());
/** A local date-time from a form ("2027-03-04T18:30") as "Thu 4 Mar, 18:30". */
export const fmtWhen = (v?: string): string => (v ? new Date(v + ':00Z').toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) : '—');
