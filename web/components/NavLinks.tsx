'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavGroup } from '@/lib/nav';

export function NavLinks({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Main">
      {groups.map((g, i) => (
        <div key={i}>
          {g.label && <h3>{g.label}</h3>}
          {g.items.map(([href, label]) => {
            const on = path === href || (href !== '/dashboard' && path.startsWith(href + '/'));
            return <Link key={href} href={href} aria-current={on ? 'page' : undefined}>{label}</Link>;
          })}
        </div>
      ))}
    </nav>
  );
}
