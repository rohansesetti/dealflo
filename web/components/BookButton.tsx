'use client';
import type { ReactNode } from 'react';
import type { Role } from '@/lib/validation';

export const BOOK_EVENT = 'dealflo:book';

/** Opens the booking dialog, optionally with a role already chosen. */
export function BookButton({ role, className, plain, children }: { role?: Role; className?: string; plain?: boolean; children: ReactNode }) {
  return (
    <button type="button" className={plain ? undefined : className} onClick={() => window.dispatchEvent(new CustomEvent(BOOK_EVENT, { detail: { role } }))}>
      {children}
    </button>
  );
}
