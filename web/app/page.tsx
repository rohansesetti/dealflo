import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Landing } from '@/components/Landing';
import { Splash } from '@/components/Splash';
import { homeFor } from '@/lib/nav';
import { currentUser } from '@/lib/auth';

/** The front door: log in or create an account. Members who are already logged in go straight in. */
export default async function Page() {
  const me = (await cookies()).has('dealflo_session') ? await currentUser().catch(() => null) : null;
  if (me) redirect(homeFor(me));
  return <><Splash /><Landing /></>;
}
