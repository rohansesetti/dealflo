// Every record the platform stores. One collection per type; ids are strings.
// The storage backend is swappable (see lib/db/index.ts); the app only uses the DocStore interface below.

export const ROLES = ['founder', 'investor', 'dealmaker', 'advisor', 'student', 'partner', 'irm'] as const;
export type Role = (typeof ROLES)[number];
/** Roles anyone can sign up as. IRM (team) accounts come only from TEAM_EMAILS. */
export const SELF_SERVE_ROLES = ['founder', 'investor', 'dealmaker', 'advisor', 'student', 'partner'] as const satisfies readonly Role[];
export const ROLE_LABEL: Record<Role, string> = { founder: 'Founder', investor: 'Investor', dealmaker: 'Dealmaker', advisor: 'Advisor', student: 'Student', partner: 'Partner firm', irm: 'Investor Relationship Manager' };
/** What kind of firm a partner is; decides their tools. */
export const PARTNER_TYPES = ['Accountant', 'R&D and grants', 'Financial planner', 'Wealth manager', 'Law firm', 'Other'] as const;
export type PartnerType = (typeof PARTNER_TYPES)[number];
const KYC_STATUSES = ['none', 'pending', 'verified', 'failed'] as const;

export const SECTORS = ['B2B software', 'Fintech', 'Health', 'Climate', 'Consumer', 'Deep tech', 'Education', 'Media', 'Property', 'Sport'] as const;
export const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Growth'] as const;
export const RELIEFS = ['SEIS', 'EIS', 'SEIS/EIS', 'None'] as const;
export const DEAL_STATUSES = ['draft', 'review', 'live', 'closing', 'closed'] as const;
export const DOC_FOLDERS = ['Pitch', 'Financials', 'Legal', 'Team', 'Product', 'Other'] as const;
export const AA_STATUSES = ['Not started', 'Applied', 'Approved', 'Not needed'] as const;
export const READY_AREAS = ['Team', 'Market', 'Product', 'Traction', 'Financials', 'Legal', 'Round terms', 'Data room'] as const;
export const MEMO_SECTIONS = ['Summary', 'Problem and market', 'Product', 'Traction', 'Team', 'Round terms', 'Risks', 'Recommendation'] as const;
export const INVESTOR_CATEGORIES = ['High net worth', 'Sophisticated', 'Restricted'] as const;

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  org: string;
  passwordHash: string;
  createdAt: string;
  investorCategory?: (typeof INVESTOR_CATEGORIES)[number];
  investorCertifiedAt?: string;
  sectors?: string[];
  stages?: string[];
  reliefPref?: string;
  ticketMax?: number;
  todoDone?: Record<string, string>;
  course?: Record<string, number[]>;
  declined?: string[];
  commStatus?: Record<string, 'Due' | 'Invoiced' | 'Paid'>;
  commissionPct?: number;
  /** the IRM who looks after this investor */
  irmId?: string;
  /** who invited them, by referral code */
  referredBy?: string;
  /** team can suspend an account; suspended members can't sign in */
  suspended?: boolean;
  bio?: string;
  /* partner firms */
  partnerType?: PartnerType;
  /** the public landing page for a partner firm: /p/<slug> */
  partnerSlug?: string;
  /* clients who joined through a partner firm */
  partnerId?: string;
  /** the client lets that firm see their Dealflo investments and certificates */
  sharePartner?: boolean;
  /* investor onboarding (identity, appropriateness, cooling-off) */
  kyc?: { status: (typeof KYC_STATUSES)[number]; provider: 'stripe' | 'manual'; ref?: string; at: string; note?: string };
  quiz?: { passedAt?: string; attempts: { at: string; score: number; of: number; wrong?: string[] }[] };
  /** when they asked to see investments; the first offer can be shown 24 hours later */
  offerRequestedAt?: string;
  /** when they came back after the cooling-off and confirmed */
  offerConfirmedAt?: string;
  /* accounting software (tokens encrypted at rest) */
  ledger?: { provider: 'xero' | 'quickbooks'; tenantId: string; org: string; token: string; expiresAt: string; connectedAt: string; syncedAt?: string; cash?: number };
  /* account security */
  emailVerifiedAt?: string;
  /** two-step login with an authenticator app. secret is encrypted; recovery holds hashes of unused recovery codes */
  totp?: { secret: string; enabledAt?: string; recovery: string[]; lastStep?: number; show?: string };
  passwordChangedAt?: string;
  lastLoginAt?: string;
  /** where they came from: utm_source, a partner firm, a referral */
  source?: string;
  /** reminder emails already sent, so each goes once: key -> when */
  nudges?: Record<string, string>;
  /** emails this member has turned off. Security and money emails always go */
  emailOff?: EmailTopic[];
}
/** Emails a member can turn off. */
export const EMAIL_TOPICS = ['deals', 'messages'] as const;
export type EmailTopic = (typeof EMAIL_TOPICS)[number];
export type PublicUser = Omit<User, 'passwordHash'>;

interface Session { id: string; userId: string; expiresAt: string }
interface EmailIndex { id: string; userId: string }

/** One deck or video. `slides` is only used by the invented demo companies. */
export interface Pitch { id: string; kind: 'deck' | 'video'; title: string; url?: string; nda?: boolean; slides?: PitchSlide[] }
export interface PitchSlide { title: string; text?: string; points?: [label: string, value: string][] }

export interface Deal {
  id: string;
  founderId: string;
  company: string;
  tagline: string;
  sector: string;
  stage: string;
  location: string;
  relief: (typeof RELIEFS)[number];
  round: number;
  valuation: number;
  minTicket: number;
  minClose: number;
  instrument: string;
  closes: string;
  teaser: string;
  highlights: string[];
  risks: string[];
  status: (typeof DEAL_STATUSES)[number];
  /** amount the company says is committed outside Dealflo */
  preCommitted: number;
  contactName?: string;
  website?: string;
  createdAt: string;
  /** Investor Ready™: 0–5 per area, set by the team, with a note on what to fix */
  readiness?: Record<string, number>;
  readinessNotes?: Record<string, string>;
  /** HMRC advance assurance for SEIS/EIS */
  aa?: (typeof AA_STATUSES)[number];
  aaUpdatedAt?: string;
  lead?: string;
  leadAmount?: number;
  /** invite-only: only invited investors, the founder and the team can see it */
  private?: boolean;
  invited?: string[];
  featured?: boolean;
  /** the one pitch video on deals saved before `pitches` existed */
  video?: string;
  /** decks and videos shown on the deal page, in order */
  pitches?: Pitch[];
  /** later rounds, used to value holdings */
  rounds?: { date: string; valuation: number; note: string }[];
  /** figures for the investor page's charts, read from the pitch deck or typed in by the founder */
  facts?: DealFacts;
  /** what the deck reader found, waiting for the founder to review before it's shown */
  factsDraft?: DealFacts;
}

/** The numbers behind a deal page's charts. Every figure comes from the company: its deck, its accounts or the founder. */
export interface DealFacts {
  /** headline numbers, e.g. { label: 'Contracted revenue', value: '£410k' } */
  metrics: { label: string; value: string; note?: string }[];
  /** revenue by period, in pounds; kind says what was measured */
  revenue: { period: string; amount: number }[];
  revenueKind: 'Revenue' | 'Annual recurring revenue' | 'Monthly recurring revenue' | 'Sales';
  /** how the round will be spent, in percent */
  useOfFunds: { label: string; pct: number }[];
  market?: { tam?: number; sam?: number; som?: number; note?: string };
  milestones: { when: string; text: string; done: boolean }[];
  team: { name: string; role: string; background?: string }[];
  /** the deal in plain English, written from the deck (with AI) or by the founder, reviewed before it shows */
  brief?: { summary: string; problem?: string; solution?: string; whyNow?: string; model?: string; ai?: boolean };
  /** show monthly revenue from the founder's Financials (Xero, QuickBooks or typed in) instead of the deck's */
  useAccounts?: boolean;
  source: 'deck' | 'founder';
  deckName?: string;
  updatedAt: string;
  /** a Dealflo analyst compared the figures with the deck and accounts */
  checkedBy?: string; checkedAt?: string;
}
export interface DealDoc { id: string; dealId: string; name: string; folder: string; url: string; createdAt: string }
export interface Nda { id: string; dealId: string; userId: string; createdAt: string }
export interface Commit {
  id: string; dealId: string; userId: string; type: 'soft' | 'hard'; amount: number; createdAt: string;
  /** closing steps, set by the team: see lib/closing.ts */
  signed?: boolean; funds?: boolean; issued?: boolean; cert?: boolean; claimed?: boolean;
  stepAt?: Record<string, string>;
  /** the share issue date (YYYY-MM-DD). HMRC's tax year and three-year hold count from it */
  issuedOn?: string;
  mark?: { value: number; date: string; note: string };
}
export interface DealView { id: string; dealId: string; userId: string; count: number; first: string; last: string; docs: string[] }
export interface Question { id: string; dealId: string; userId: string; text: string; answer?: string; answeredAt?: string; createdAt: string }
interface Saved { id: string; userId: string; dealId: string; createdAt: string }
interface Note { id: string; userId: string; ref: string; text: string; updatedAt: string }
export interface Task { id: string; userId: string; text: string; due: string; done: boolean; createdAt: string }
export interface DealUpdate { id: string; dealId: string; userId: string; title: string; body: string; sentTo: number; createdAt: string }
/** text is encrypted at rest (lib/messages.ts); pair is the two ids sorted and joined with ~ */
export interface Message { id: string; from: string; to: string; text: string; createdAt: string; pair?: string; readAt?: string }
/** One row per conversation, so the inbox never reads every message. id = pair. last is encrypted. */
export interface Thread { id: string; a: string; b: string; count: number; lastAt: string; lastFrom: string; last: string; unread: Record<string, number>; createdAt: string }
export interface Touch { id: string; irmId: string; investorId: string; dealId?: string; kind: string; note: string; next: string; done: boolean; createdAt: string }
/** A member's request to the team: a question, a problem, or something they want done for them. */
export const REQUEST_TYPES = ['Find me deals', 'Introduce me to someone', 'Help with my raise', 'Tax relief and certificates', 'Book a call with the team', 'A deal', 'My account', 'Payments and fees', 'Something is broken', 'Other'] as const;
export const TICKET_STATUSES = ['New', 'In progress', 'Waiting on member', 'Done'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];
export const PRIORITIES = ['Normal', 'High', 'Urgent'] as const;
export interface Ticket {
  id: string; userId: string; subject: string; topic: string; body: string;
  /** 'Open' and 'Closed' are from before the request desk; read them with ticketStatus() */
  status: TicketStatus | 'Open' | 'Closed';
  priority?: (typeof PRIORITIES)[number];
  /** reply-by time for the team */
  due?: string;
  /** the conversation after the first message; team: true marks the team's replies */
  thread?: { by: string; text: string; at: string; team: boolean }[];
  /** first-version single reply, still shown */
  reply?: string; repliedBy?: string;
  assignee?: string; notes: { by: string; text: string; at: string }[];
  /** error reference the member was shown, if they came from an error page */
  ref?: string;
  createdAt: string; updatedAt?: string; doneAt?: string;
}
export interface Intro {
  id: string; userId: string; kind: 'founder' | 'investor'; name: string; company: string; email: string; note: string;
  status: 'Submitted' | 'Reviewing' | 'Listed' | 'Raising' | 'Closed' | 'Declined';
  raised?: number; commission?: number; paid?: boolean; payoutRequestedAt?: string; createdAt: string;
}

/** What an investor is looking for. Live deals that fit raise an alert. */
export interface DealRequest {
  id: string; userId: string; title: string;
  sectors: string[]; stages: string[]; relief: 'Any' | 'SEIS' | 'EIS';
  /** the cheque they'd write; deals with a higher minimum ticket don't fit */
  ticket: number;
  maxValuation: number;
  keywords: string;
  active: boolean;
  /** investor asked the team to look for this directly */
  askTeam: boolean;
  handledBy?: string; handledAt?: string; teamNote?: string;
  createdAt: string;
}
export interface Alert { id: string; userId: string; requestId: string; dealId: string; read: boolean; createdAt: string }

/** Money owed to a partner firm, recorded by the team. */
interface PartnerFee { id: string; partnerId: string; text: string; amount: number; status: 'Due' | 'Paid'; createdAt: string; paidAt?: string }

/** A founder's R&D tax relief and grants position. */
export const RND_STATUSES = ['Open', 'With a partner', 'Claim filed', 'Credit received'] as const;
interface RndCase {
  id: string; founderId: string; company: string; periodEnd: string; firstClaim: boolean;
  spend: number; total: number; lossMaking: boolean; estimate: number; scheme: 'Merged scheme' | 'ERIS';
  grant?: { name: string; amount: number; matchNeeded: number };
  wantsHelp: boolean; share: boolean; partnerId?: string; status: (typeof RND_STATUSES)[number]; createdAt: string; updatedAt: string;
}

/** A syndicate run by a dealmaker: members back the deals the lead picks. */
interface Syndicate {
  id: string; leadId: string; name: string; thesis: string; carry: number; minTicket: number;
  status: 'Pending' | 'Approved' | 'Closed';
  members: string[]; applicants: string[];
  /** deal id -> the lead's note on why they back it */
  picks: Record<string, string>;
  createdAt: string;
}

export const PROSPECT_STAGES = ['New', 'Contacted', 'Replied', 'Call booked', 'Signed up', 'Invested', 'Not now'] as const;
export type ProspectStage = (typeof PROSPECT_STAGES)[number];
export const PROSPECT_KINDS = ['Angel', 'Exited founder', 'Family office', 'Wealth manager', 'Accountant', 'VC fund', 'Founder', 'Other'] as const;
/** Someone the team is reaching out to who isn't a member yet. Id is derived from the email, so imports never duplicate. */
export interface Prospect {
  id: string; email: string; name: string; firm: string; title: string; phone: string; linkedin: string;
  kind: (typeof PROSPECT_KINDS)[number]; source: string; tags: string[];
  stage: ProspectStage; ownerId?: string;
  /** outreach emails sent so far */
  sent: number; lastTouch?: string; next?: string;
  notes: { by: string; text: string; at: string }[];
  userId?: string;
  createdAt: string;
}
export interface Template { id: string; name: string; subject: string; body: string; createdBy: string; createdAt: string }

/** A row in one of the list-style tools (treasury, IP, invoices, analyses...). The module config in lib/modules.ts says who sees it. */
export interface Rec { id: string; module: string; userId: string; data: Record<string, string | number | boolean>; createdAt: string; updatedAt: string }
interface Memo { id: string; dealId: string; sections: Record<string, string>; analystId?: string; signedAt?: string; updatedAt: string }
interface DealEvent {
  id: string; title: string; starts: string; place: string; online: string; capacity: number; about: string; dealIds: string[];
  guests: { email: string; name: string; checkedIn: boolean }[]; createdBy: string; createdAt: string; followedUp?: boolean;
}
interface Rsvp { id: string; eventId: string; userId: string; status: 'Going' | 'Waitlist'; checkedIn: boolean; createdAt: string }

/** A one-time link or login step. id is the sha256 of the token, so the token itself is never stored. */
export interface OneTime { id: string; userId: string; kind: 'verify' | 'reset' | 'login'; expiresAt: string; attempts: number; createdAt: string }
/** Every email the site tried to send (never the body: some hold sign-in links). */
interface OutboxRow { id: string; to: string; userId?: string; kind: string; subject: string; status: 'sent' | 'failed' | 'not sent'; error?: string; createdAt: string }
/** Server errors, grouped: id is a hash of the message and the page. */
interface ErrorRow { id: string; message: string; path: string; kind: string; digest?: string; count: number; firstAt: string; lastAt: string; resolved: boolean; alerted?: string }
/** Who did what. Team and admin actions, sign-ins to team accounts, security changes. */
interface AuditRow { id: string; by: string; action: string; target?: string; detail?: string; at: string }
/** Cookieless page counts for one day: no visitor ids, no IP addresses. id: YYYY-MM-DD */
interface DayStats { id: string; views: number; pages: Record<string, number>; sources: Record<string, number> }
/** Site-wide switches the admins control. One row, id 'site'. */
export interface SiteSettings { id: string; banner?: string; bannerTone?: 'info' | 'warn'; signupsPaused?: boolean; updatedBy?: string; updatedAt?: string }

interface Collections {
  users: User; sessions: Session; emails: EmailIndex;
  deals: Deal; docs: DealDoc; ndas: Nda; commits: Commit; views: DealView; questions: Question; saved: Saved;
  notes: Note; tasks: Task; updates: DealUpdate; messages: Message; threads: Thread; touch: Touch; tickets: Ticket; intros: Intro;
  requests: DealRequest; alerts: Alert; prospects: Prospect; templates: Template;
  records: Rec; memos: Memo; events: DealEvent; rsvps: Rsvp;
  partnerFees: PartnerFee; rnd: RndCase; syndicates: Syndicate;
  onetime: OneTime; outbox: OutboxRow; errors: ErrorRow; audit: AuditRow; daystats: DayStats; settings: SiteSettings;
}
export type Col = keyof Collections;
export type Row<K extends Col> = Collections[K];

export interface DocStore {
  get<K extends Col>(col: K, id: string): Promise<Row<K> | null>;
  /** All rows, optionally only those whose fields equal the given values. */
  list<K extends Col>(col: K, where?: Partial<Row<K>>): Promise<Row<K>[]>;
  put<K extends Col>(col: K, row: Row<K>): Promise<void>;
  /** Insert only if the id is free; returns false if it already exists. Must be atomic. */
  create<K extends Col>(col: K, row: Row<K>): Promise<boolean>;
  patch<K extends Col>(col: K, id: string, fields: Partial<Row<K>>): Promise<Row<K> | null>;
  remove(col: Col, id: string): Promise<void>;
}
