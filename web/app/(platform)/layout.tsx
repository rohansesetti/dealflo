import type { ReactNode } from 'react';
import Link from 'next/link';
import './platform.css';
import { requireUser } from '@/lib/auth';
import { NAV } from '@/lib/nav';
import { ROLE_LABEL } from '@/lib/db/types';
import { NavLinks } from '@/components/NavLinks';
import { logout } from '../(auth)/actions';

export const dynamic = 'force-dynamic';

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const me = await requireUser();
  return (
    <div className="pf">
      <aside className="side">
        <Link className="brand" href="/dashboard"><i aria-hidden="true" />Dealflo</Link>
        <NavLinks groups={NAV[me.role]} />
        <div className="who"><b>{me.name}</b><span>{ROLE_LABEL[me.role]}{me.org ? ` · ${me.org}` : ''}</span><form action={logout}><button>Log out</button></form></div>
      </aside>
      <main className="main" id="main">{children}</main>
    </div>
  );
}
