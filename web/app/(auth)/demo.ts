'use server';
import { resetMigrationFlag } from '@/lib/messages';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { startSession } from '@/lib/auth';
import { DEMO_ACCOUNTS, demoMode, seedDemo } from '@/lib/demo';

/** One-click sign-in as a demo account. Only works in demo mode, never in production. */
export async function demoLogin(fd: FormData): Promise<void> {
  if (!demoMode()) redirect('/login');
  const a = DEMO_ACCOUNTS.find((x) => x.key === fd.get('who'));
  const idx = a ? await db().get('emails', a.email) : null;
  if (!idx) redirect('/login?error=' + encodeURIComponent('Load the demo data first.'));
  await startSession(idx!.userId);
  redirect(a!.key === 'investor' ? '/deals' : '/dashboard');
}
export async function resetDemo(): Promise<void> {
  if (!demoMode()) redirect('/login');
  await seedDemo();
  resetMigrationFlag();
  redirect('/login?ok=' + encodeURIComponent('Demo data loaded. Pick an account below.'));
}
