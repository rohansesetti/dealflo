import 'server-only';
// The wrapper every form action uses: checks who is signed in and their role, runs the change,
// then sends them back with a short message. Errors meant for the member are FormErrors.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from './auth';
import { FormError, str } from './form';
import type { PublicUser, Role } from './db';

export const safeBack = (fd: FormData) => {
  const b = str(fd, 'back', 200);
  return /^\/[A-Za-z0-9/_-]*$/.test(b) && !b.startsWith('//') ? b : '/dashboard';
};
export const withMsg = (path: string, key: 'ok' | 'error', msg: string) => `${path}?${key}=${encodeURIComponent(msg)}`;

export function act(roles: readonly Role[] | null, handler: (fd: FormData, u: PublicUser) => Promise<string | void>, check?: (u: PublicUser) => boolean) {
  return async (fd: FormData): Promise<void> => {
    const u = await requireUser(roles ?? undefined);
    if (check && !check(u)) redirect('/dashboard');
    const back = safeBack(fd);
    let msg: string | void;
    try {
      msg = await handler(fd, u);
    } catch (e) {
      if (e instanceof FormError) redirect(withMsg(back, 'error', e.message));
      throw e;
    }
    revalidatePath('/', 'layout');
    redirect(msg ? withMsg(back, 'ok', msg) : back);
  };
}
export const must = <T,>(v: T | null | undefined, msg = 'Not found'): T => { if (v == null) throw new FormError(msg); return v; };
