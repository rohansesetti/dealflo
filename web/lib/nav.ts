import type { Role } from './db/types';

export type NavItem = [href: string, label: string];
export type NavGroup = { label?: string; items: NavItem[] };

const COMMON: NavGroup = { label: 'Account', items: [['/messages', 'Messages'], ['/support', 'Support'], ['/profile', 'Profile']] };

export const NAV: Record<Role, NavGroup[]> = {
  founder: [{ items: [['/dashboard', 'Dashboard']] }, { label: 'Raise', items: [['/my-deals', 'My deals']] }, COMMON],
  investor: [{ items: [['/dashboard', 'Dashboard']] }, { label: 'Invest', items: [['/deals', 'Marketplace'], ['/requests', 'Deal requests'], ['/saved', 'Saved deals'], ['/rooms', 'Deal rooms']] }, { label: 'Portfolio', items: [['/portfolio', 'Portfolio'], ['/relief', 'SEIS/EIS tracker']] }, COMMON],
  irm: [{ items: [['/dashboard', 'Dashboard']] }, { label: 'Deals', items: [['/my-deals', 'All deals'], ['/deals', 'Marketplace'], ['/team', 'Applications']] }, { label: 'Investors', items: [['/outreach', 'Outreach'], ['/requests', 'Deal requests'], ['/matching', 'Matchmaking'], ['/crm', 'CRM'], ['/intros', 'Introductions']] }, { label: 'Firm', items: [['/reports', 'Reports']] }, COMMON],
  dealmaker: [{ items: [['/dashboard', 'Dashboard']] }, { label: 'Deals', items: [['/intros', 'Introductions & payouts']] }, COMMON],
  advisor: [{ items: [['/dashboard', 'Dashboard']] }, COMMON],
  student: [{ items: [['/dashboard', 'Dashboard']] }, { label: 'Learn', items: [['/courses', 'Courses']] }, COMMON],
};
