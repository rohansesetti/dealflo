'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavGroup } from '@/lib/nav';
import { Icon, iconFor } from './Icon';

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
            return <Link key={href} href={href} aria-current={on ? 'page' : undefined}><Icon name={iconFor(href)} />{label}</Link>;
          })}
        </div>
      ))}
    </nav>
  );
}
