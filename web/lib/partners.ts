import 'server-only';
import { redirect } from 'next/navigation';
import { requireUser } from './auth';
import { partnerMay } from './nav';
import { db, type PartnerType, type PublicUser } from './db';
import { publicUser } from './auth';
import { siteUrl } from './integrations/secret';

/** Everyone who joined through this firm, and what the firm may see of each. */
export async function partnerBook(partnerId: string) {
  const [users, fees, rnd] = await Promise.all([db().list('users', { partnerId }), db().list('partnerFees', { partnerId }), db().list('rnd')]);
  const clients = users.map(publicUser).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    clients, fees: fees.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    investors: clients.filter((c) => c.role === 'investor'), founders: clients.filter((c) => c.role === 'founder'),
    sharing: clients.filter((c) => c.sharePartner),
    rnd: rnd.filter((r) => r.partnerId === partnerId || clients.some((c) => c.id === r.founderId && c.sharePartner)),
  };
}
export const partnerLink = (u: PublicUser) => `${siteUrl()}/p/${u.partnerSlug}`;
export const joinLink = (u: PublicUser, role: 'investor' | 'founder') => `${siteUrl()}/signup?partner=${u.partnerSlug}&role=${role}`;

/** What the firm's clients come to Dealflo for, by firm type. Used on the firm's public page and in its kit. */
export const PITCH: Record<PartnerType, { who: string; headline: string; lede: string; points: [string, string][] }> = {
  Accountant: { who: 'clients', headline: 'Reviewed SEIS and EIS investments for your clients.', lede: 'Clients with a large tax bill or a recent gain can back reviewed UK start-ups, and you get their certificates and a year-end tax pack in one place.', points: [['Tax relief, set out properly', 'Every deal shows its SEIS or EIS status. Investors get a tax pack each year for their return.'], ['Certificates in one place', 'SEIS3 and EIS3 certificates land in Dealflo, where you can see them with your client’s permission.'], ['Founders ready to raise', 'Start-up clients get an Investor Ready™ review, a memo and a round run to one close.']] },
  'R&D and grants': { who: 'founders', headline: 'Raise the rest of the round alongside the claim.', lede: 'Your clients’ R&D credits and grants go further with equity behind them. Dealflo prepares founders for investors and raises the match funding many grants need.', points: [['Match funding', 'Grant winners who need to fund their share of the project can raise it on Dealflo.'], ['Investor Ready™', 'An eight-area review and a memo written the way investors read.'], ['Two-way', 'Founders on Dealflo who need an R&D claim are passed to partner firms.']] },
  'Financial planner': { who: 'clients', headline: 'A considered home for the high-risk part of a plan.', lede: 'For clients who have used their pension and ISA allowances and understand the risks, Dealflo offers reviewed early-stage investments with SEIS and EIS relief.', points: [['Reviewed deals only', 'Scored, written up by an analyst and opened in a single round.'], ['Proper onboarding', 'Identity checks, an appropriateness test and a 24-hour cooling-off for every new investor.'], ['Year-end tax pack', 'Everything the client needs for their return in one document.']] },
  'Wealth manager': { who: 'clients', headline: 'Early-stage deals, without building a team for them.', lede: 'Give clients access to reviewed UK start-ups and SEIS/EIS relief alongside the portfolio you already manage.', points: [['Reviewed deals only', 'Scored, written up by an analyst and opened in a single round.'], ['One SPV per deal', 'Clean holdings, a minimum close and documents set out before anyone commits.'], ['Reporting', 'Holdings valued at the latest round and a tax pack every year.']] },
  'Law firm': { who: 'clients', headline: 'From legal prep to a funded round.', lede: 'Founders you prepare for a raise can take the round to Dealflo’s investors, with an Investor Ready™ review and one clean close.', points: [['Investor Ready™', 'An eight-area review and fix list.'], ['One SPV per deal', 'One line on the cap table, a minimum close, documents up front.'], ['Investors who have read the memo', 'Every investor signs an NDA and sees the data room before committing.']] },
  Other: { who: 'clients', headline: 'Reviewed UK start-ups, in one place.', lede: 'Founders raise and investors back reviewed companies, with SEIS and EIS relief flagged up front.', points: [['Reviewed deals only', 'Scored and written up before investors see them.'], ['One SPV per deal', 'A minimum close and documents up front.'], ['Tax relief', 'SEIS and EIS status on every deal and a year-end tax pack.']] },
};

/** Opens a partner tool only for firm types that have it (and, where allowed, the Dealflo team). Others go back to their overview. */
export async function requirePartnerTool(path: string, team = false): Promise<PublicUser> {
  const me = await requireUser(team ? ['partner', 'irm'] : ['partner']);
  if (me.role === 'partner' && !partnerMay(me, path)) redirect(`/partner?error=${encodeURIComponent('That tool isn’t part of your firm’s workspace.')}`);
  return me;
}
