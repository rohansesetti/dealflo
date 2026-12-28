import type { PartnerType, PublicUser, Role } from './db/types';
import { onboarded } from './onboarding';

type NavItem = [href: string, label: string];
export type NavGroup = { label?: string; items: NavItem[] };

const DASH: NavGroup = { items: [['/dashboard', 'Dashboard']] };
const account = (extra: NavItem[] = []): NavGroup => ({ label: 'Account', items: [['/messages', 'Messages'], ['/notifications', 'Notifications'], ['/calendar', 'Calendar'], ['/t/calls', 'Video calls'], ...extra, ['/support', 'Ask the team'], ['/profile', 'Profile']] });
const community = (extra: NavItem[] = []): NavGroup => ({ label: 'Community', items: [['/feed', 'Feed'], ['/events', 'Events'], ['/network', 'Members'], ['/t/videos', 'Videos'], ...extra] });
const earn: NavItem[] = [['/rewards', 'Rewards'], ['/invite', 'Invite and earn']];

const NAV: Record<Role, NavGroup[]> = {
  founder: [DASH,
    { label: 'Raise', items: [['/my-deals', 'My deals'], ['/calc/raise', 'Raise calculator'], ['/ready', 'Investor Ready™'], ['/t/opps', 'Opportunities'], ['/t/services', 'Find advisors'], ['/t/negotiations', 'Negotiations'], ['/t/invoices', 'Invoices']] },
    { label: 'Company', items: [['/t/treasury', 'Treasury'], ['/t/financials', 'Financials'], ['/t/captable', 'Cap table'], ['/rnd', 'R&D and grants'], ['/connections', 'Accounting software']] },
    { label: 'IP royalties', items: [['/t/ip', 'IP assets'], ['/t/ipoffer', 'Royalty offerings'], ['/t/royalties', 'Royalty payments']] },
    community([['/companies', 'Companies'], ['/t/library', 'Library'], ['/t/hours', 'Office hours']]), account(earn)],
  investor: [DASH,
    { label: 'Invest', items: [['/deals', 'Marketplace'], ['/pitches', 'Pitches'], ['/requests', 'Deal requests'], ['/syndicates', 'Syndicates'], ['/saved', 'Saved deals'], ['/rooms', 'Deal rooms'], ['/companies', 'Companies']] },
    { label: 'Portfolio', items: [['/portfolio', 'Portfolio'], ['/calc/returns', 'Returns and relief'], ['/calc/portfolio', 'Spreading your money'], ['/relief', 'SEIS/EIS tracker'], ['/tax-pack', 'Tax pack'], ['/t/secondary', 'Secondary market']] },
    { label: 'IP royalties', items: [['/t/ipoffer', 'Royalty offerings'], ['/t/ipinvest', 'My IP investments']] },
    community([['/t/news', 'News'], ['/t/library', 'Library']]), account([['/t/negotiations', 'Negotiations'], ...earn])],
  irm: [DASH,
    { label: 'Deals', items: [['/my-deals', 'All deals'], ['/pipeline', 'Pipeline'], ['/deals', 'Marketplace'], ['/pitches', 'Pitches'], ['/team', 'Applications'], ['/syndicates', 'Syndicates'], ['/companies', 'Companies']] },
    { label: 'Investors', items: [['/partner/calculator', 'Relief planner'], ['/outreach', 'Outreach'], ['/requests', 'Deal requests'], ['/matching', 'Matchmaking'], ['/crm', 'CRM'], ['/intros', 'Introductions'], ['/t/connections', 'Connections'], ['/t/secondary', 'Secondary market']] },
    { label: 'Firm', items: [['/support', 'Requests'], ['/reports', 'Reports'], ['/users', 'Members'], ['/partners', 'Partner firms'], ['/t/contracts', 'Contracts'], ['/t/analyses', 'Student analyses'], ['/rewards', 'Leaderboards']] },
    community([['/t/news', 'News'], ['/t/library', 'Library'], ['/t/cases', 'Case studies'], ['/t/mentors', 'Mentor sessions'], ['/t/hours', 'Office hours']]),
    { label: 'Account', items: [['/messages', 'Messages'], ['/notifications', 'Notifications'], ['/calendar', 'Calendar'], ['/t/calls', 'Video calls'], ['/two-step', 'Two-step login'], ['/profile', 'Profile']] }],
  dealmaker: [DASH,
    { label: 'Deals', items: [['/intros', 'Introductions & payouts'], ['/calc/earnings', 'Earnings calculator'], ['/syndicates', 'My syndicates'], ['/companies', 'Companies']] },
    { label: 'Learn', items: [['/courses', 'Dealmaker playbook'], ['/t/library', 'Library'], ['/t/cases', 'Case studies']] },
    community(), account(earn)],
  advisor: [DASH,
    { label: 'Practice', items: [['/t/clients', 'My clients'], ['/t/services', 'Services and rates'], ['/t/hours', 'Office hours'], ['/t/invoices', 'Invoices'], ['/t/negotiations', 'Negotiations'], ['/t/opps', 'Opportunities'], ['/t/mentors', 'Mentor sessions']] },
    community([['/companies', 'Companies'], ['/t/news', 'News'], ['/t/library', 'Library']]), account(earn)],
  student: [DASH,
    { label: 'Learn', items: [['/courses', 'Courses'], ['/t/analyses', 'Deal analyses'], ['/t/mentors', 'Mentor sessions'], ['/t/hours', 'Office hours'], ['/t/cases', 'Case studies'], ['/t/library', 'Library']] },
    community([['/companies', 'Companies']]), account([['/rewards', 'Rewards']])],
  partner: [],
};

/** Each kind of partner firm gets the tools that fit its work. */
const PARTNER_TOOLS: Record<PartnerType, NavItem[]> = {
  Accountant: [['/partner/clients', 'Clients'], ['/partner/calculator', 'Relief planner'], ['/partner/gains', 'Gains finder'], ['/partner/kit', 'Tax-year campaign']],
  'R&D and grants': [['/partner/rnd', 'R&D cases'], ['/partner/clients', 'Founders you referred'], ['/partner/kit', 'Campaign kit']],
  'Financial planner': [['/partner/clients', 'Clients'], ['/partner/calculator', 'Relief planner'], ['/partner/gains', 'Gains finder'], ['/partner/kit', 'Tax-year campaign']],
  'Wealth manager': [['/partner/clients', 'Clients'], ['/partner/calculator', 'Relief planner'], ['/partner/gains', 'Gains finder'], ['/partner/kit', 'Tax-year campaign']],
  'Law firm': [['/partner/clients', 'Founders and clients'], ['/partner/kit', 'Campaign kit']],
  Other: [['/partner/clients', 'Clients'], ['/partner/kit', 'Campaign kit']],
};
/** Each firm type only gets its own tools: an accountant never sees R&D cases, an R&D firm never sees the relief planner. */
export const partnerMay = (u: { role: string; partnerType?: string }, path: string) => u.role === 'partner' && PARTNER_TOOLS[(u.partnerType as PartnerType) ?? 'Other']?.some(([h]) => h === path) === true;

const ADMIN: NavGroup = { label: 'Admin', items: [['/admin', 'Overview'], ['/admin/members', 'People and access'], ['/admin/growth', 'Growth'], ['/admin/health', 'Site health'], ['/admin/log', 'Activity log'], ['/admin/seedlegals', 'SeedLegals model']] };

/** The sidebar for one person: their role's groups, tailored by firm type and onboarding progress. Admins get the admin portal. */
export function navFor(u: PublicUser, admin = false): NavGroup[] {
  if (u.role === 'irm' && admin) return [NAV.irm[0]!, ADMIN, ...NAV.irm.slice(1)];
  if (u.role === 'partner') return [
    { items: [['/partner', 'Overview']] },
    { label: u.partnerType ?? 'Your firm', items: PARTNER_TOOLS[u.partnerType ?? 'Other'] },
    { label: 'Community', items: [['/events', 'Events'], ['/feed', 'Feed'], ['/network', 'Members']] },
    { label: 'Account', items: [['/messages', 'Messages'], ['/notifications', 'Notifications'], ['/calendar', 'Calendar'], ['/support', 'Ask the team'], ['/profile', 'Profile']] },
  ];
  const groups = NAV[u.role];
  if (u.role === 'investor' && !onboarded(u)) return [{ items: [['/dashboard', 'Dashboard'], ['/onboarding', 'Get set up']] }, ...groups.slice(1)];
  return groups;
}

/** Where a member lands after logging in: set-up investors go straight to deals, everyone else to their dashboard. */
export const homeFor = (u: PublicUser) => (u.role === 'investor' && onboarded(u) ? '/deals' : '/dashboard');
