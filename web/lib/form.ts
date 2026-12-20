// Reading and checking form fields on the server. Anything a browser sends is untrusted.
import { httpsUrl } from './validation';

const clean = (v: string) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

export class FormError extends Error {}

export function str(fd: FormData, key: string, max = 500, required = false): string {
  const v = fd.get(key);
  const s = typeof v === 'string' ? clean(v).slice(0, max) : '';
  if (required && !s) throw new FormError(`Missing ${key}`);
  return s;
}
export function num(fd: FormData, key: string, min = 0, max = 1e10): number {
  const n = Number(str(fd, key, 30));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}
export function oneOf<T extends string>(fd: FormData, key: string, list: readonly T[], fallback?: T): T {
  const v = str(fd, key, 100);
  if ((list as readonly string[]).includes(v)) return v as T;
  if (fallback !== undefined) return fallback;
  throw new FormError(`Bad ${key}`);
}
export function link(fd: FormData, key: string, required = false): string {
  const raw = str(fd, key, 500);
  const u = httpsUrl(raw);
  if ((raw && !u) || (required && !u)) throw new FormError('Links must be full https:// addresses.');
  return u;
}
export function day(fd: FormData, key: string): string {
  const v = str(fd, key, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}
export const id = (fd: FormData, key = 'id'): string => {
  const v = str(fd, key, 120, true);
  if (!/^[A-Za-z0-9_-]+$/.test(v)) throw new FormError('Bad id');
  return v;
};
export const lines = (s: string, max = 12) => s.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, max);
