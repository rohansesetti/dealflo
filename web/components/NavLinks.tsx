'use client';
import { useEffect } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavGroup } from '@/lib/nav';
import { Icon, iconFor } from './Icon';

/** On while the page behind this link loads. The styles in globals.css dim the page and show the diamond.
 *  Don't swap this for a loading.tsx: with one, pages stop updating after a form is saved (Next 15.5). */
function Loading() {
  const { pending } = useLinkStatus();
  return pending ? <span className="navload" role="status"><span className="sr">Loading</span></span> : null;
}

export function NavLinks({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  // Close the phone menu after moving to another page.
  useEffect(() => { const t = document.getElementById('navt') as HTMLInputElement | null; if (t) t.checked = false; }, [path]);
  return (
    <nav aria-label="Main">
      {groups.map((g, i) => (
        <div key={i}>
          {g.label && <h3>{g.label}</h3>}
          {g.items.map(([href, label]) => {
            const on = path === href || (href !== '/dashboard' && path.startsWith(href + '/'));
            return <Link key={href} href={href} aria-current={on ? 'page' : undefined}><Icon name={iconFor(href)} />{label}<Loading /></Link>;
          })}
        </div>
      ))}
    </nav>
  );
}
