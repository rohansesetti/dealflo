// Business rules, as pure functions over loaded data, so they are easy to test and reuse.
import type { Alert, Commit, Deal, DealDoc, DealRequest, DealView, Intro, Nda, PublicUser, Question, Task, Ticket, Touch } from './db/types';
import { daysTo, money, today } from './format';
import { COURSES } from './courses';
import { onboarded } from './onboarding';
import { overdue, ticketStatus } from './tickets';

export interface Snap {
  me: PublicUser;
  users: PublicUser[];
  deals: Deal[]; commits: Commit[]; ndas: Nda[]; questions: Question[]; docs: DealDoc[]; views: DealView[];
  touch: Touch[]; tickets: Ticket[]; intros: Intro[]; tasks: Task[];
  applicationsNew: number;
  /** investor: their unread deal alerts. */
  alerts?: Alert[];
  /** team: requests where an investor asked the team and nobody has replied. */
  askingTeam?: DealRequest[];
  /** team: outreach follow-ups due today for this member (or unassigned). */
  outreachDue?: number;
}

export const isOpen = (d: Deal) => d.status === 'live' || d.status === 'closing';
/** Who can see a deal. Invite-only deals are hidden from everyone but invited investors, the founder and the team. */
export const visibleTo = (d: Deal, u: Pick<PublicUser, 'id' | 'role'>) => u.role === 'irm' || d.founderId === u.id || (['live', 'closing', 'closed'].includes(d.status) && (!d.private || (d.invited ?? []).includes(u.id)));

/** Investor Ready™: eight areas, five points each. A deal that scores this much or more has earned the mark. */
export const READY_PASS = 28;
export const readyScore = (d: Pick<Deal, 'readiness'>): number | null => (d.readiness && Object.keys(d.readiness).length ? Object.values(d.readiness).reduce((a, n) => a + (Number(n) || 0), 0) : null);

/** Value of a holding: a manual mark wins; otherwise the latest later round re-prices it (post-money to post-money). */
export function holdingValue(c: Commit, d?: Deal): { value: number; source: 'mark' | 'round' | 'cost' } {
  if (c.mark) return { value: c.mark.value, source: 'mark' };
  const last = d?.rounds?.filter((r) => r.date >= c.createdAt.slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date)).pop();
  const entry = d ? d.valuation + d.round : 0;
  if (last && entry) return { value: (c.amount * last.valuation) / entry, source: 'round' };
  return { value: c.amount, source: 'cost' };
}

export function dealStats(d: Deal, commits: Commit[]) {
  let hard = +d.preCommitted || 0, soft = 0, n = 0;
  for (const c of commits) if (c.dealId === d.id) { if (c.type === 'hard') hard += +c.amount; else soft += +c.amount; n++; }
  const round = +d.round || 0;
  return { hard, soft, n, round, pct: round ? Math.min(100, ((hard + soft) / round) * 100) : 0 };
}
/** Income tax relief rate. A deal approved for both schemes is shown at the lower EIS rate to stay conservative. */
export const reliefRate = (d?: Pick<Deal, 'relief'> | null) => (d?.relief === 'SEIS' ? 0.5 : d?.relief === 'EIS' || d?.relief === 'SEIS/EIS' ? 0.3 : 0);
export const equityPct = (d: Pick<Deal, 'round' | 'valuation'>) => (d.valuation ? (d.round / d.valuation) * 100 : 0);

export function fitScore(p: PublicUser, d: Deal): { score: number; why: string[] } {
  let s = 0; const why: string[] = [];
  const sec = p.sectors ?? [], stg = p.stages ?? [];
  if (!sec.length || sec.includes(d.sector)) { s += sec.length ? 40 : 20; if (sec.length) why.push(d.sector); }
  if (!stg.length || stg.includes(d.stage)) { s += stg.length ? 20 : 10; if (stg.length) why.push(d.stage); }
  const rp = p.reliefPref && p.reliefPref !== 'Any' ? p.reliefPref : '';
  if (!rp || d.relief === rp || d.relief === 'SEIS/EIS') { s += rp ? 20 : 10; if (rp) why.push(rp); }
  if (!p.ticketMax || !d.minTicket || d.minTicket <= p.ticketMax) { s += 20; if (p.ticketMax) why.push('ticket fits'); }
  return { score: s, why };
}

/** 0–100 interest score for one investor across a founder's deals. */
export function heat(x: { views: number; docs: number; nda: number; q: number; soft: number; hard: number; last: string }) {
  const idle = x.last ? Math.floor((Date.now() - new Date(x.last).getTime()) / 86_400_000) : 99;
  return Math.max(0, Math.min(100, x.views * 4 + x.docs * 8 + x.nda * 15 + x.q * 12 + (x.soft ? 25 : 0) + (x.hard ? 40 : 0) - Math.max(0, idle - 7)));
}

export function weekly<T extends { createdAt: string }>(items: T[], n = 8): [string, number][] {
  const out: [string, number][] = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = Date.now() - i * 7 * 86_400_000, start = end - 7 * 86_400_000;
    const label = 'w/c ' + new Date(start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    out.push([label, items.filter((x) => { const t = new Date(x.createdAt).getTime(); return t > start && t <= end; }).length]);
  }
  return out;
}

/** Running total at the end of each of the last n weeks (count, or the sum of val). */
export function trend<T extends { createdAt: string }>(items: T[], val: (x: T) => number = () => 1, n = 12): [string, number][] {
  const out: [string, number][] = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = Date.now() - i * 7 * 86_400_000;
    const label = i === 0 ? 'Today' : new Date(end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    out.push([label, items.reduce((a, x) => (new Date(x.createdAt).getTime() <= end ? a + val(x) : a), 0)]);
  }
  return out;
}

export interface Todo { id: string; text: string; sub?: string; href: string; tone?: 'bad' | 'gold' | 'ok' }

/** What this member should do next, built from their own data. Dismissed items stay hidden. */
export function todos(s: Snap): Todo[] {
  const { me } = s, out: Todo[] = [];
  const add = (t: Todo) => out.push(t);
  const nm = (id: string) => s.users.find((u) => u.id === id)?.name ?? 'A member';
  if (me.role === 'founder') {
    const mine = s.deals.filter((d) => d.founderId === me.id);
    if (!mine.length) add({ id: 'firstdeal', text: 'Create your first deal', sub: 'The team reviews it before investors see it.', href: '/my-deals', tone: 'gold' });
    for (const d of mine) {
      const st = dealStats(d, s.commits);
      if (d.status === 'draft') add({ id: 'draft-' + d.id, text: `Finish and submit ${d.company} for review`, sub: "Investors can't see it until the team approves it.", href: `/my-deals/${d.id}`, tone: 'gold' });
      const q = s.questions.filter((x) => x.dealId === d.id && !x.answer).length;
      if (q) add({ id: `q-${d.id}-${q}`, text: `Answer ${q} investor question${q > 1 ? 's' : ''} on ${d.company}`, sub: 'Answers are shown to everyone in the room.', href: `/my-deals/${d.id}#questions`, tone: 'bad' });
      const docs = s.docs.filter((x) => x.dealId === d.id).length;
      if (['review', 'live'].includes(d.status) && docs < 3) add({ id: `docs-${d.id}-${docs}`, text: `Add documents to the ${d.company} data room (${docs} so far)`, sub: 'Investors expect the deck, model and cap table.', href: `/my-deals/${d.id}#docs` });
      const dt = daysTo(d.closes);
      if (d.status === 'live' && dt != null && dt >= 0 && dt <= 14) add({ id: 'close-' + d.id, text: `${d.company} closes in ${dt} day${dt === 1 ? '' : 's'}`, sub: `${money(st.hard)} committed of ${money(st.round)}.`, href: `/my-deals/${d.id}#engagement`, tone: 'gold' });
      if (d.status === 'live' && d.minClose && st.hard >= d.minClose) add({ id: 'min-' + d.id, text: `${d.company} has reached its minimum close`, sub: 'Tell the team when you want to start closing.', href: '/support', tone: 'ok' });
    }
  }
  if (me.role === 'investor') {
    const mine = s.commits.filter((c) => c.userId === me.id);
    if (!onboarded(me)) add({ id: 'onboard', text: 'Finish getting set up', sub: 'Investor status, identity, a short risk check and 24 hours to think it over.', href: '/onboarding', tone: 'bad' });
    if (!mine.length) add({ id: 'firstdeal', text: 'Find your first deal', sub: 'Every company on Dealflo has been reviewed first.', href: '/deals', tone: 'gold' });
    for (const c of mine) {
      const d = s.deals.find((x) => x.id === c.dealId);
      if (!d) continue;
      if (c.type === 'soft' && isOpen(d)) add({ id: `soft-${c.id}-${c.amount}`, text: `Firm up your ${money(c.amount)} soft-circle on ${d.company}`, sub: d.closes ? `Round closes ${d.closes}` : undefined, href: `/deals/${d.id}#commit`, tone: 'gold' });
      if (c.type === 'hard' && !c.signed && !c.funds) add({ id: 'sign-' + c.id, text: `Sign your documents for ${d.company}`, sub: 'The team sends them to you.', href: '/portfolio', tone: 'gold' });
      if (c.type === 'hard' && c.signed && !c.funds) add({ id: 'fund-' + c.id, text: `Send funds for your ${money(c.amount)} commitment to ${d.company}`, sub: 'The team sends the client account details.', href: `/deals/${d.id}`, tone: 'bad' });
      if (c.type === 'hard' && c.issued && !c.cert && reliefRate(d)) add({ id: 'cert-' + c.id, text: `Waiting for your SEIS/EIS certificate from ${d.company}`, sub: 'We’re chasing it. You need it to claim relief.', href: '/relief' });
    }
    const al = s.alerts ?? [];
    if (al.length) {
      const d = s.deals.find((x) => x.id === al[0]!.dealId);
      add({ id: `alerts-${al.length}-${al[0]!.id}`, text: al.length > 1 ? `${al.length} new deals fit your requests` : d && onboarded(me) ? `${d.company} fits your deal request` : 'A new deal fits your deal request', sub: 'Reviewed and live now.', href: '/requests', tone: 'gold' });
    }
    if (!(me.sectors ?? []).length) add({ id: 'thesis', text: 'Set your investment thesis', sub: 'We use it to match you to deals.', href: '/profile' });
    const signed = new Set(s.ndas.filter((n) => n.userId === me.id).map((n) => n.dealId));
    if (onboarded(me)) s.deals.filter((d) => d.status === 'live' && visibleTo(d, me) && !signed.has(d.id) && fitScore(me, d).score >= 60 && !(me.declined ?? []).includes(d.id)).slice(0, 3)
      .forEach((d) => add({ id: 'match-' + d.id, text: `New match: ${d.company}`, sub: `${d.sector} · ${d.stage} · ${money(d.round)}`, href: `/deals/${d.id}` }));
  }
  if (me.role === 'irm') {
    s.touch.filter((t) => t.irmId === me.id && !t.done && t.next && t.next <= today())
      .forEach((t) => add({ id: 'touch-' + t.id, text: `Follow up ${nm(t.investorId)}`, sub: t.note, href: '/crm', tone: 'bad' }));
    if (s.outreachDue) add({ id: `outreach-${today()}-${s.outreachDue}`, text: `${s.outreachDue} outreach follow-up${s.outreachDue > 1 ? 's' : ''} due`, sub: 'Email them, then mark sent.', href: '/outreach', tone: 'bad' });
    const ask = s.askingTeam ?? [];
    if (ask.length) add({ id: `ask-${ask.length}-${ask[0]!.id}`, text: `${ask.length} investor${ask.length > 1 ? 's' : ''} asked the team to find a deal`, sub: 'Reply from Deal requests.', href: '/requests', tone: 'gold' });
    const rv = s.deals.filter((d) => d.status === 'review').length;
    if (rv) add({ id: 'review-' + rv, text: `${rv} deal${rv > 1 ? 's' : ''} waiting for review`, sub: 'Approve or send back.', href: '/my-deals', tone: 'gold' });
    if (s.applicationsNew) add({ id: 'intake-' + s.applicationsNew, text: `${s.applicationsNew} new application${s.applicationsNew > 1 ? 's' : ''} from the homepage`, sub: 'Read their material before the call.', href: '/team', tone: 'gold' });
    const mine = s.tickets.filter((t) => ['New', 'In progress'].includes(ticketStatus(t)) && (t.assignee === me.id || !t.assignee));
    const late = mine.filter((t) => overdue(t)).length;
    if (mine.length) add({ id: `tk-${mine.length}-${late}`, text: `${mine.length} request${mine.length > 1 ? 's' : ''} waiting on you${late ? `, ${late} late` : ''}`, sub: 'Yours, plus any nobody has picked up.', href: '/support?v=todo', tone: late ? 'bad' : 'gold' });
    const intros = s.intros.filter((i) => i.status === 'Submitted').length;
    if (intros) add({ id: 'intros-' + intros, text: `${intros} new introduction${intros > 1 ? 's' : ''} from dealmakers`, href: '/intros' });
  }
  if (me.role === 'dealmaker') {
    const mine = s.intros.filter((i) => i.userId === me.id);
    if (!mine.length) add({ id: 'first', text: 'Make your first introduction', sub: 'Send us a founder raising, or an investor looking for deals.', href: '/intros', tone: 'gold' });
    mine.filter((i) => i.commission && !i.paid && !i.payoutRequestedAt).forEach((i) => add({ id: 'pay-' + i.id, text: `Request payout for ${i.company || i.name}`, sub: `${money(i.commission!)} approved`, href: '/intros', tone: 'ok' }));
  }
  if (me.role === 'student') {
    const c = me.course ?? {};
    COURSES.forEach((k) => { const n = (c[k.id] ?? []).length; if (n && n < k.lessons.length) add({ id: `course-${k.id}-${n}`, text: `Continue “${k.title}”`, sub: `${n} of ${k.lessons.length} lessons done`, href: '/courses' }); });
    if (!Object.keys(c).length) add({ id: 'startcourse', text: 'Start your first course', sub: 'Begin with “Reading a pitch deck”.', href: '/courses', tone: 'gold' });
  }
  const done = me.todoDone ?? {};
  return out.filter((t) => !done[t.id]);
}
