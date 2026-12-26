import type { ReactNode } from 'react';
import Link from 'next/link';
import { Instrument_Sans } from 'next/font/google';
import './platform.css';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { navFor } from '@/lib/nav';
import { ROLE_LABEL } from '@/lib/db/types';
import { visibleTo } from '@/lib/domain';
import { Splash } from '@/components/Splash';
import { NavLinks } from '@/components/NavLinks';
import { Icon, iconFor } from '@/components/Icon';
import { CommandPalette, type PaletteItem } from '@/components/CommandPalette';
import { logout } from '../(auth)/actions';
import { isAdmin, siteSettings } from '@/lib/admin';
import { resendVerification } from './actions';

export const dynamic = 'force-dynamic';

const ui = Instrument_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap', axes: ['wdth'] });
const BADGE: Record<string, string> = { irm: 'Team', founder: 'Founder', investor: 'Investor', dealmaker: 'Dealmaker', advisor: 'Advisor', student: 'Student', partner: 'Partner' };
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '·';

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const me = await requireUser();
  const groups = navFor(me, isAdmin(me));
  const site = await siteSettings();

  // What the search box can jump to: this role's pages, then the deals this person can open.
  const items: PaletteItem[] = groups.flatMap((g) => g.items.map(([href, label]) => ({ href, label, group: g.label ?? 'Home', icon: iconFor(href) })));
  let unread = 0;
  if (['investor', 'irm', 'founder'].includes(me.role)) {
    const deals = await db().list('deals');
    for (const d of deals) {
      if (me.role === 'founder') { if (d.founderId === me.id) items.push({ href: `/my-deals/${d.id}`, label: d.company, group: 'Your deal', icon: 'folder' }); }
      else if (visibleTo(d, me) && (me.role === 'irm' || ['live', 'closing'].includes(d.status))) items.push({ href: `/deals/${d.id}`, label: d.company, group: d.sector || 'Deal', icon: 'building' });
    }
  }
  if (me.role === 'investor') unread = (await db().list('alerts', { userId: me.id, read: false })).length;

  return (
    <div className={`pf ${ui.variable}`}>
      <Splash />
      <aside className="side">
        <Link className="brand" href="/dashboard"><i aria-hidden="true" />Dealflo<small>{BADGE[me.role] ?? ROLE_LABEL[me.role]}</small></Link>
        <input type="checkbox" id="navt" className="navt" aria-label="Show menu" />
        <label htmlFor="navt" className="navb" aria-hidden="true"><Icon name="grid" size={16} />Menu</label>
        <NavLinks groups={groups} />
        <div className="who">
          <span className="av" aria-hidden="true">{initials(me.name)}</span>
          <div><b>{me.name}</b><span>{me.org || ROLE_LABEL[me.role]}</span></div>
          <form action={logout}><button aria-label="Log out" title="Log out"><Icon name="logout" size={17} /></button></form>
        </div>
      </aside>
      <div className="body">
        <header className="top">
          <CommandPalette items={items} />
          <span className="sp" />
          <Link className="bell" href="/notifications" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}><Icon name="bell" size={19} />{unread > 0 && <b>{unread > 9 ? '9+' : unread}</b>}</Link>
        </header>
        {site.banner && <div className={`sitebar${site.bannerTone === 'warn' ? ' warn' : ''}`} role="status">{site.banner}</div>}
        {!me.emailVerifiedAt && <form action={resendVerification} className="verifybar"><input type="hidden" name="back" value="/dashboard" /><span>Please confirm your email: we sent a link to <b>{me.email}</b>.</span><button className="btn xs o">Send it again</button></form>}
        <main className="main" id="main">{children}</main>
      </div>
    </div>
  );
}
