import 'server-only';
// Admins are team accounts listed in ADMIN_EMAILS. If ADMIN_EMAILS is empty, every team account is an admin.
import { redirect } from 'next/navigation';
import { requireUser } from './auth';
import { db, type PublicUser, type SiteSettings } from './db';

export function adminEmails(): Set<string> {
  return new Set((process.env.ADMIN_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
}
export function isAdmin(u: Pick<PublicUser, 'role' | 'email'>): boolean {
  if (u.role !== 'irm') return false;
  const a = adminEmails();
  return a.size === 0 || a.has(u.email.toLowerCase());
}
export async function requireAdmin(): Promise<PublicUser> {
  const u = await requireUser(['irm']);
  if (!isAdmin(u)) redirect('/dashboard');
  return u;
}
export async function siteSettings(): Promise<SiteSettings> {
  return (await db().get('settings', 'site')) ?? { id: 'site' };
}
