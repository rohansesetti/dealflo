import 'server-only';
// Site numbers for the admin portal: cookieless page counts and the member funnel.
import { db, type User } from './db';
import { onboarded } from './onboarding';
import { pagePath } from './errors';

const today = () => new Date().toISOString().slice(0, 10);

/** Adds one page view. Only the page and where the visit came from are kept: no ids, no IP addresses. */
export async function countView(path: string, source: string): Promise<void> {
  const id = today(), p = pagePath(path), s = source.slice(0, 60) || 'Direct';
  const row = (await db().get('daystats', id)) ?? { id, views: 0, pages: {}, sources: {} };
  row.views += 1;
  if (Object.keys(row.pages).length < 500 || row.pages[p]) row.pages[p] = (row.pages[p] ?? 0) + 1;
  if (Object.keys(row.sources).length < 200 || row.sources[s]) row.sources[s] = (row.sources[s] ?? 0) + 1;
  await db().put('daystats', row);
}

export const daysBack = (n: number) => [...Array(n)].map((_, i) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); return d.toISOString().slice(0, 10); });

export interface FunnelStep { label: string; n: number }
/** Investor funnel for members who joined in the period: each step counts people who reached it. */
export async function investorFunnel(since: string): Promise<FunnelStep[]> {
  const [users, ndas, commits] = await Promise.all([db().list('users', { role: 'investor' }), db().list('ndas'), db().list('commits')]);
  const c = users.filter((u) => u.createdAt >= since);
  const has = (u: User, rows: { userId: string }[]) => rows.some((r) => r.userId === u.id);
  return [
    { label: 'Signed up', n: c.length },
    { label: 'Confirmed email', n: c.filter((u) => u.emailVerifiedAt).length },
    { label: 'Investor status', n: c.filter((u) => u.investorCertifiedAt).length },
    { label: 'ID verified', n: c.filter((u) => u.kyc?.status === 'verified').length },
    { label: 'Passed the quiz', n: c.filter((u) => u.quiz?.passedAt).length },
    { label: 'Ready to invest', n: c.filter((u) => onboarded(u)).length },
    { label: 'Signed an NDA', n: c.filter((u) => has(u, ndas)).length },
    { label: 'Committed', n: c.filter((u) => has(u, commits.filter((x) => x.type === 'hard'))).length },
  ];
}
