import type { ReactNode } from 'react';
import Link from 'next/link';
import './platform.css';
import { requireUser } from '@/lib/auth';
import { NAV } from '@/lib/nav';
import { ROLE_LABEL } from '@/lib/db/types';
import { NavLinks } from '@/components/NavLinks';
import { Icon } from '@/components/Icon';
import { logout } from '../(auth)/actions';

export const dynamic = 'force-dynamic';

const BADGE: Record<string, string> = { irm: 'Team', founder: 'Founder', investor: 'Investor', dealmaker: 'Dealmaker', advisor: 'Advisor', student: 'Student' };
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '·';

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const me = await requireUser();
  return (
    <div className="pf">
      <aside className="side">
        <Link className="brand" href="/dashboard"><i aria-hidden="true" />Dealflo<small>{BADGE[me.role] ?? ROLE_LABEL[me.role]}</small></Link>
        <input type="checkbox" id="navt" className="navt" aria-label="Show menu" />
        <label htmlFor="navt" className="navb" aria-hidden="true"><Icon name="grid" size={16} />Menu</label>
        <NavLinks groups={NAV[me.role]} />
        <div className="who">
          <span className="av" aria-hidden="true">{initials(me.name)}</span>
          <div><b>{me.name}</b><span>{me.org || ROLE_LABEL[me.role]}</span></div>
          <form action={logout}><button aria-label="Log out" title="Log out"><Icon name="logout" size={17} /></button></form>
        </div>
      </aside>
      <main className="main" id="main">{children}</main>
    </div>
  );
}
