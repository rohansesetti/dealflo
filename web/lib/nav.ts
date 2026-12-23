import type { Role } from './db/types';

export type NavItem = [href: string, label: string];
export type NavGroup = { label?: string; items: NavItem[] };

const DASH: NavGroup = { items: [['/dashboard', 'Dashboard']] };
const account = (extra: NavItem[] = []): NavGroup => ({ label: 'Account', items: [['/messages', 'Messages'], ['/notifications', 'Notifications'], ['/calendar', 'Calendar'], ['/t/calls', 'Video calls'], ...extra, ['/support', 'Support'], ['/profile', 'Profile']] });
const community = (extra: NavItem[] = []): NavGroup => ({ label: 'Community', items: [['/feed', 'Feed'], ['/events', 'Events'], ['/network', 'Members'], ['/t/videos', 'Videos'], ...extra] });
const earn: NavItem[] = [['/rewards', 'Rewards'], ['/invite', 'Invite and earn']];

export const NAV: Record<Role, NavGroup[]> = {
  founder: [DASH,
    { label: 'Raise', items: [['/my-deals', 'My deals'], ['/ready', 'Investor Ready™'], ['/t/opps', 'Opportunities'], ['/t/services', 'Find advisors'], ['/t/negotiations', 'Negotiations'], ['/t/invoices', 'Invoices']] },
    { label: 'Company', items: [['/t/treasury', 'Treasury'], ['/t/financials', 'Financials'], ['/t/captable', 'Cap table']] },
    { label: 'IP royalties', items: [['/t/ip', 'IP assets'], ['/t/ipoffer', 'Royalty offerings'], ['/t/royalties', 'Royalty payments']] },
    community([['/companies', 'Companies'], ['/t/library', 'Library'], ['/t/hours', 'Office hours']]), account(earn)],
  investor: [DASH,
    { label: 'Invest', items: [['/deals', 'Marketplace'], ['/requests', 'Deal requests'], ['/saved', 'Saved deals'], ['/rooms', 'Deal rooms'], ['/companies', 'Companies']] },
    { label: 'Portfolio', items: [['/portfolio', 'Portfolio'], ['/relief', 'SEIS/EIS tracker'], ['/t/secondary', 'Secondary market']] },
    { label: 'IP royalties', items: [['/t/ipoffer', 'Royalty offerings'], ['/t/ipinvest', 'My IP investments']] },
    community([['/t/news', 'News'], ['/t/library', 'Library']]), account([['/t/negotiations', 'Negotiations'], ...earn])],
  irm: [DASH,
    { label: 'Deals', items: [['/my-deals', 'All deals'], ['/pipeline', 'Pipeline'], ['/deals', 'Marketplace'], ['/team', 'Applications'], ['/companies', 'Companies']] },
    { label: 'Investors', items: [['/outreach', 'Outreach'], ['/requests', 'Deal requests'], ['/matching', 'Matchmaking'], ['/crm', 'CRM'], ['/intros', 'Introductions'], ['/t/connections', 'Connections'], ['/t/secondary', 'Secondary market']] },
    { label: 'Firm', items: [['/reports', 'Reports'], ['/users', 'Members'], ['/t/contracts', 'Contracts'], ['/t/analyses', 'Student analyses'], ['/rewards', 'Leaderboards']] },
    community([['/t/news', 'News'], ['/t/library', 'Library'], ['/t/cases', 'Case studies'], ['/t/mentors', 'Mentor sessions'], ['/t/hours', 'Office hours']]), account()],
  dealmaker: [DASH,
    { label: 'Deals', items: [['/intros', 'Introductions & payouts'], ['/companies', 'Companies']] },
    { label: 'Learn', items: [['/courses', 'Dealmaker playbook'], ['/t/library', 'Library'], ['/t/cases', 'Case studies']] },
    community(), account(earn)],
  advisor: [DASH,
    { label: 'Practice', items: [['/t/clients', 'My clients'], ['/t/services', 'Services and rates'], ['/t/hours', 'Office hours'], ['/t/invoices', 'Invoices'], ['/t/negotiations', 'Negotiations'], ['/t/opps', 'Opportunities'], ['/t/mentors', 'Mentor sessions']] },
    community([['/companies', 'Companies'], ['/t/news', 'News'], ['/t/library', 'Library']]), account(earn)],
  student: [DASH,
    { label: 'Learn', items: [['/courses', 'Courses'], ['/t/analyses', 'Deal analyses'], ['/t/mentors', 'Mentor sessions'], ['/t/hours', 'Office hours'], ['/t/cases', 'Case studies'], ['/t/library', 'Library']] },
    community([['/companies', 'Companies']]), account([['/rewards', 'Rewards']])],
};
