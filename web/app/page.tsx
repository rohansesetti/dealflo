import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Landing } from '@/components/Landing';
import { Splash } from '@/components/Splash';
import { currentUser } from '@/lib/auth';

/** The front door: log in or create an account. Members who are already logged in go straight to their dashboard. */
export default async function Page() {
  if ((await cookies()).has('dealflo_session') && (await currentUser().catch(() => null))) redirect('/dashboard');
  return <><Splash /><Landing /></>;
}
