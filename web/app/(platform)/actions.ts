'use server';
// Every change a member can make. Each action checks who is signed in, what their role allows,
// and validates every field before writing. Errors and confirmations come back as a short message on the page.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { requireUser } from '@/lib/auth';
import { db, nowIso, PARTNER_TYPES, RND_STATUSES, DEAL_STATUSES, DOC_FOLDERS, RELIEFS, SECTORS, STAGES, INVESTOR_CATEGORIES, PROSPECT_KINDS, PROSPECT_STAGES, SELF_SERVE_ROLES, EMAIL_TOPICS, AA_STATUSES, READY_AREAS, MEMO_SECTIONS, type PublicUser, type Role, type Deal, type Commit, type DealRequest, type Prospect, type Rec } from '@/lib/db';
import { FormError, str, num, oneOf, link, day, id, lines } from '@/lib/form';
import { fitScore, isOpen, visibleTo, READY_PASS } from '@/lib/domain';
import { MODULE, canEdit, canWrite, embedUrl, type Module } from '@/lib/modules';
import { COURSES } from '@/lib/courses';
import { addDays, today } from '@/lib/format';
import { advanceProspect, alertMatches, markCurrentSeen, prospectId } from '@/lib/pipeline';
import { readContacts } from '@/lib/outreach';
import { onboarded, onboarding, nextAttemptAt, scoreQuiz, QUIZ_PASS } from '@/lib/onboarding';
import { identityProvider, startStripeCheck } from '@/lib/integrations/identity';
import { sync as ledgerSync } from '@/lib/integrations/ledger';
import { rndEstimate } from '@/lib/rnd';
import { dueFor } from '@/lib/tickets';
import { audit } from '@/lib/audit';
import { canMessage, overLimit, postMessage } from '@/lib/messages';
import { sendEmail, tell, link as mailLink } from '@/lib/email';
import { CLOSING_STEPS, STEP } from '@/lib/closing';

const safeBack = (fd: FormData) => {
  const b = str(fd, 'back', 200);
  return /^\/[A-Za-z0-9/_-]*$/.test(b) && !b.startsWith('//') ? b : '/dashboard';
};
const withMsg = (path: string, key: 'ok' | 'error', msg: string) => `${path}?${key}=${encodeURIComponent(msg)}`;

function act(roles: readonly Role[] | null, handler: (fd: FormData, u: PublicUser) => Promise<string | void>) {
  return async (fd: FormData): Promise<void> => {
    const u = await requireUser(roles ?? undefined);
    const back = safeBack(fd);
    let msg: string | void;
    try {
      msg = await handler(fd, u);
    } catch (e) {
      if (e instanceof FormError) redirect(withMsg(back, 'error', e.message));
      throw e;
    }
    revalidatePath('/', 'layout');
    redirect(msg ? withMsg(back, 'ok', msg) : back);
  };
}
const must = <T,>(v: T | null | undefined, msg = 'Not found'): T => { if (v == null) throw new FormError(msg); return v; };
const owns = (d: Deal, u: PublicUser) => u.role === 'irm' || d.founderId === u.id;
const newId = () => randomUUID();
const certified = (u: PublicUser) => onboarded(u);

/* ---------------- email confirmation ---------------- */
export const resendVerification = act(null, async (_fd, u) => {
  if (u.emailVerifiedAt) return 'Your email is already confirmed.';
  const { issue } = await import('@/lib/onetime');
  const t = await issue(u.id, 'verify', 7 * 24 * 60);
  await sendEmail({ to: u.email, userId: u.id, kind: 'confirm email', subject: 'Confirm your email for Dealflo', lines: [`Hi ${u.name.split(' ')[0]},`, 'Please confirm this is your email address. The link works for 7 days.'], button: { label: 'Confirm my email', url: mailLink(`/api/verify?t=${t}`) } });
  return `We’ve sent a new link to ${u.email}.`;
});

/* ---------------- profile ---------------- */
export const saveProfile = act(null, async (fd, u) => {
  const fields: Record<string, unknown> = { name: str(fd, 'name', 120, true), org: str(fd, 'org', 160), bio: str(fd, 'bio', 400) || undefined };
  if (u.role === 'investor') {
    fields.sectors = fd.getAll('sectors').filter((s): s is string => typeof s === 'string' && (SECTORS as readonly string[]).includes(s));
    fields.stages = fd.getAll('stages').filter((s): s is string => typeof s === 'string' && (STAGES as readonly string[]).includes(s));
    fields.reliefPref = oneOf(fd, 'reliefPref', ['Any', 'SEIS', 'EIS'], 'Any');
    fields.ticketMax = num(fd, 'ticketMax', 0, 1e8) || undefined;
  }
  if (u.role === 'irm') fields.commissionPct = num(fd, 'commissionPct', 0, 20);
  await db().patch('users', u.id, fields);
  return 'Profile saved.';
});
export const saveEmailChoices = act(null, async (fd, u) => {
  await db().patch('users', u.id, { emailOff: EMAIL_TOPICS.filter((t) => fd.get(t) !== 'on') });
  return 'Email choices saved.';
});
export const certifyInvestor = act(['investor'], async (fd, u) => {
  const cat = oneOf(fd, 'category', INVESTOR_CATEGORIES);
  if (fd.get('confirm') !== 'on' || fd.get('risk') !== 'on') throw new FormError('Tick both boxes to confirm.');
  await db().patch('users', u.id, { investorCategory: cat, investorCertifiedAt: nowIso() });
  return 'Thanks. Your investor status is confirmed.';
});

/* ---------------- dashboard: to-dos and private tasks ---------------- */
export const dismissTodo = act(null, async (fd, u) => {
  const key = str(fd, 'todo', 200, true);
  const me = must(await db().get('users', u.id));
  await db().patch('users', u.id, { todoDone: { ...(me.todoDone ?? {}), [key]: nowIso() } });
});
export const addTask = act(null, async (fd, u) => {
  await db().put('tasks', { id: newId(), userId: u.id, text: str(fd, 'text', 200, true), due: day(fd, 'due'), done: false, createdAt: nowIso() });
});
export const toggleTask = act(null, async (fd, u) => {
  const t = must(await db().get('tasks', id(fd)));
  if (t.userId !== u.id) throw new FormError('Not your task.');
  await db().patch('tasks', t.id, { done: !t.done });
});
export const deleteTask = act(null, async (fd, u) => {
  const t = must(await db().get('tasks', id(fd)));
  if (t.userId !== u.id) throw new FormError('Not your task.');
  await db().remove('tasks', t.id);
});

/* ---------------- deals: founders and the team ---------------- */
function parseDeal(fd: FormData, u: PublicUser, old: Deal | null): Deal {
  const wanted = oneOf(fd, 'status', DEAL_STATUSES, old?.status ?? 'draft');
  const status = u.role === 'irm' ? wanted : (['draft', 'review'] as string[]).includes(wanted) ? wanted : (old?.status ?? 'draft');
  const deal: Deal = {
    id: old?.id ?? newId(),
    founderId: old?.founderId ?? u.id,
    company: str(fd, 'company', 120, true),
    tagline: str(fd, 'tagline', 200),
    sector: oneOf(fd, 'sector', SECTORS),
    stage: oneOf(fd, 'stage', STAGES),
    location: str(fd, 'location', 80) || 'UK',
    relief: oneOf(fd, 'relief', RELIEFS, 'None'),
    round: num(fd, 'round', 0, 1e9),
    valuation: num(fd, 'valuation', 0, 1e11),
    minTicket: num(fd, 'minTicket', 0, 1e8),
    minClose: num(fd, 'minClose', 0, 1e9),
    instrument: str(fd, 'instrument', 60) || 'Equity',
    closes: day(fd, 'closes'),
    teaser: str(fd, 'teaser', 4000),
    highlights: lines(str(fd, 'highlights', 4000)),
    risks: lines(str(fd, 'risks', 4000)),
    status: status as Deal['status'],
    preCommitted: num(fd, 'preCommitted', 0, 1e9),
    contactName: str(fd, 'contactName', 120),
    website: link(fd, 'website'),
    createdAt: old?.createdAt ?? nowIso(),
  };
  if (!deal.round) throw new FormError(`Add the round size for ${deal.company}.`);
  return deal;
}
export const saveDeal = act(['founder', 'irm'], async (fd, u) => {
  const existingId = str(fd, 'id', 120);
  const old = existingId ? await db().get('deals', existingId) : null;
  if (old && !owns(old, u)) throw new FormError('Not your deal.');
  const deal = parseDeal(fd, u, old);
  await db().put('deals', deal);
  const alerted = isOpen(deal) ? await alertMatches(deal) : 0;
  if (!old) redirect(withMsg(`/my-deals/${deal.id}`, 'ok', deal.status === 'review' ? 'Submitted for review.' : 'Deal saved.'));
  return alerted ? `Saved. ${alerted} investor${alerted === 1 ? '' : 's'} alerted: it fits their deal request.` : 'Saved.';
});
/** Team only: load deals from a JSON file (an array of objects with the same fields as the deal form). */
export const importDeals = act(['irm'], async (fd, u) => {
  let data: unknown;
  try { data = JSON.parse(str(fd, 'json', 200_000, true)); } catch { throw new FormError('That is not valid JSON.'); }
  const list = Array.isArray(data) ? data : [data];
  if (!list.length || list.length > 50) throw new FormError('Import between 1 and 50 deals at a time.');
  const deals = list.map((o) => {
    if (!o || typeof o !== 'object') throw new FormError('Each deal must be an object.');
    const f = new FormData();
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) f.set(k, Array.isArray(v) ? v.join('\n') : String(v ?? ''));
    return parseDeal(f, u, null);
  });
  let alerted = 0;
  for (const d of deals) { await db().put('deals', d); if (isOpen(d)) alerted += await alertMatches(d); }
  if (alerted) return `Imported ${deals.length} deal${deals.length === 1 ? '' : 's'}. ${alerted} investor alert${alerted === 1 ? '' : 's'} sent.`;
  return `Imported ${deals.length} deal${deals.length === 1 ? '' : 's'}.`;
});
export const addDoc = act(['founder', 'irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  await db().put('docs', { id: newId(), dealId: d.id, name: str(fd, 'name', 120, true), folder: oneOf(fd, 'folder', DOC_FOLDERS, 'Other'), url: link(fd, 'url', true), createdAt: nowIso() });
  return 'Added to the data room.';
});
export const removeDoc = act(['founder', 'irm'], async (fd, u) => {
  const doc = must(await db().get('docs', id(fd)));
  const d = must(await db().get('deals', doc.dealId));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  await db().remove('docs', doc.id);
});
export const answerQuestion = act(['founder', 'irm'], async (fd, u) => {
  const q = must(await db().get('questions', id(fd)));
  const d = must(await db().get('deals', q.dealId));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  await db().patch('questions', q.id, { answer: str(fd, 'answer', 2000, true), answeredAt: nowIso() });
  if (!q.answeredAt) await tell([q.userId], 'deals', { kind: 'question answered', subject: `${d.company} answered your question`, lines: ['You asked a question in the deal room and there’s now an answer.'], button: { label: 'Read the answer', url: mailLink(`/deals/${d.id}#questions`) } });
  return 'Answer posted.';
});
export const sendUpdate = act(['founder', 'irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  const title = str(fd, 'title', 200, true), body = str(fd, 'body', 4000, true);
  const to = [...new Set((await db().list('ndas', { dealId: d.id })).map((n) => n.userId))].filter((x) => x !== u.id);
  if (!to.length) throw new FormError('Nobody has signed the NDA yet.');
  const at = nowIso();
  for (const t of to) await postMessage(u.id, t, `${d.company} update: ${title}\n\n${body}`, { email: false });
  await tell(to, 'deals', { kind: 'company update', subject: `${d.company} posted an update`, lines: [title, 'Log in to read it. We don’t put details in emails, because they’re covered by your NDA.'], button: { label: 'Read the update', url: mailLink(`/deals/${d.id}`) } });
  await db().put('updates', { id: newId(), dealId: d.id, userId: u.id, title, body, sentTo: to.length, createdAt: at });
  return `Update sent to ${to.length} investor${to.length === 1 ? '' : 's'}.`;
});
export const setClosingStep = act(['irm'], async (fd, me) => {
  const c = must(await db().get('commits', id(fd)));
  const step = oneOf(fd, 'step', CLOSING_STEPS), on = fd.get('value') === 'on';
  const d = must(await db().get('deals', c.dealId));
  const stepAt = { ...(c.stepAt ?? {}) };
  if (on) stepAt[step] = nowIso(); else delete stepAt[step];
  const fields: Partial<Commit> = { [step]: on, stepAt };
  if (step === 'issued') {
    fields.issuedOn = on ? day(fd, 'issuedOn') || undefined : undefined;
    if (on && !fields.issuedOn) throw new FormError('Add the date the shares were issued. Tax relief counts from it.');
    if (fields.issuedOn && fields.issuedOn > today()) throw new FormError('The issue date can’t be in the future.');
  }
  await db().patch('commits', c.id, fields);
  await audit(me.id, on ? `Marked: ${STEP[step].done}` : `Undid: ${STEP[step].done}`, c.id, d.company);
  const inv = on && !c[step] ? await db().get('users', c.userId) : null;
  if (inv) await sendEmail({ to: inv.email, userId: inv.id, kind: 'investment progress', subject: `${d.company}: ${STEP[step].done.toLowerCase()}`, lines: [`Hi ${inv.name.split(' ')[0]},`, STEP[step].news(d.company)], button: { label: 'See your progress', url: mailLink('/portfolio') } });
  return on ? `Saved. ${inv ? `${inv.name} gets an email.` : ''}` : 'Undone.';
});

/* ---------------- deals: investors ---------------- */
export const signNda = act(['investor', 'irm'], async (fd, u) => {
  if (!certified(u)) throw new FormError('Finish getting set up first: see Get set up.');
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!isOpen(d) && d.status !== 'closed') throw new FormError('This deal is not open.');
  await db().create('ndas', { id: `${d.id}_${u.id}`, dealId: d.id, userId: u.id, createdAt: nowIso() });
  return 'NDA signed. The data room is open.';
});
export const askQuestion = act(['investor'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!(await db().get('ndas', `${d.id}_${u.id}`))) throw new FormError('Sign the NDA first.');
  await db().put('questions', { id: newId(), dealId: d.id, userId: u.id, text: str(fd, 'text', 1000, true), createdAt: nowIso() });
  return 'Question sent to the founder.';
});
export const commit = act(['investor'], async (fd, u) => {
  if (!certified(u)) throw new FormError('Finish getting set up first: see Get set up.');
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!isOpen(d)) throw new FormError('This round is not open.');
  if (!(await db().get('ndas', `${d.id}_${u.id}`))) throw new FormError('Sign the NDA first.');
  const amount = num(fd, 'amount', 0, 1e8);
  if (amount < (d.minTicket || 1)) throw new FormError(`The minimum is £${(d.minTicket || 1).toLocaleString('en-GB')}.`);
  if (fd.get('risk') !== 'on') throw new FormError('Confirm you understand the risks.');
  const type = oneOf(fd, 'type', ['soft', 'hard'] as const);
  const key = `${d.id}_${u.id}`;
  const old = await db().get('commits', key);
  if (old?.funds) throw new FormError('Your funds are already received; contact the team to change this.');
  await db().put('commits', { ...(old ?? {}), id: key, dealId: d.id, userId: u.id, type, amount, createdAt: old?.createdAt ?? nowIso() });
  if (type === 'hard') await advanceProspect(u.email, 'Invested', u.id);
  return type === 'hard' ? 'Commitment recorded. The team will send payment details.' : 'Soft-circle recorded.';
});
export const withdrawCommit = act(['investor'], async (fd, u) => {
  const c = must(await db().get('commits', `${id(fd, 'dealId')}_${u.id}`));
  if (c.funds) throw new FormError('Funds already received; contact the team.');
  await db().remove('commits', c.id);
  return 'Withdrawn.';
});
export const toggleSave = act(['investor'], async (fd, u) => {
  const dealId = id(fd, 'dealId');
  const key = `${u.id}_${dealId}`;
  if (await db().get('saved', key)) await db().remove('saved', key);
  else await db().put('saved', { id: key, userId: u.id, dealId, createdAt: nowIso() });
});
export const saveNote = act(null, async (fd, u) => {
  const ref = str(fd, 'ref', 120, true);
  await db().put('notes', { id: `${u.id}_${ref.replace(/[^A-Za-z0-9_-]/g, '_')}`, userId: u.id, ref, text: str(fd, 'text', 1000), updatedAt: nowIso() });
  return 'Note saved. Only you can see it.';
});
export const setMark = act(['investor'], async (fd, u) => {
  const c = must(await db().get('commits', id(fd)));
  if (c.userId !== u.id) throw new FormError('Not your holding.');
  if (fd.get('clear') === '1') { const { mark: _m, ...rest } = c; await db().put('commits', rest); return 'Back to cost.'; }
  await db().patch('commits', c.id, { mark: { value: num(fd, 'value', 0, 1e10), date: day(fd, 'date') || today(), note: str(fd, 'note', 200) } });
  return 'Value updated.';
});
export const toggleClaim = act(['investor'], async (fd, u) => {
  const c = must(await db().get('commits', id(fd)));
  if (c.userId !== u.id) throw new FormError('Not your holding.');
  if (!c.cert) throw new FormError('You need the certificate before you can claim.');
  await db().patch('commits', c.id, { claimed: !c.claimed });
});

/* ---------------- IRM ---------------- */
export const logTouch = act(['irm'], async (fd, u) => {
  await db().put('touch', { id: newId(), irmId: u.id, investorId: id(fd, 'investorId'), kind: oneOf(fd, 'kind', ['Call', 'Email', 'Meeting', 'Message', 'Event'] as const, 'Call'), note: str(fd, 'note', 500, true), next: day(fd, 'next'), done: false, createdAt: nowIso() });
  return 'Touchpoint logged.';
});
export const touchDone = act(['irm'], async (fd, u) => {
  const t = must(await db().get('touch', id(fd)));
  if (t.irmId !== u.id) throw new FormError('Not yours.');
  await db().patch('touch', t.id, { done: true });
});
export const snoozeTouch = act(['irm'], async (fd, u) => {
  const t = must(await db().get('touch', id(fd)));
  if (t.irmId !== u.id) throw new FormError('Not yours.');
  await db().patch('touch', t.id, { next: addDays(t.next > today() ? t.next : today(), 3) });
  return 'Moved 3 days.';
});
async function sendDealTo(u: PublicUser, d: Deal, investorId: string, text: string, days: number) {
  const at = nowIso();
  // Sending an invite-only deal invites the investor.
  if (d.private && !(d.invited ?? []).includes(investorId)) { d.invited = [...(d.invited ?? []), investorId]; await db().patch('deals', d.id, { invited: d.invited }); }
  await postMessage(u.id, investorId, `${text}\n\n/deals/${d.id}`);
  await db().put('touch', { id: newId(), irmId: u.id, investorId, dealId: d.id, kind: 'Message', note: 'Sent ' + d.company, next: addDays(today(), days), done: false, createdAt: at });
}
export const sendDeal = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  const inv = must(await db().get('users', id(fd, 'investorId')));
  if (inv.role !== 'investor') throw new FormError('Not an investor.');
  await sendDealTo(u, d, inv.id, str(fd, 'text', 2000, true), Number(oneOf(fd, 'days', ['3', '7', '14'] as const, '3')));
  return `Sent to ${inv.name} and a follow-up logged.`;
});
export const sendDealToAll = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  const min = num(fd, 'min', 0, 100);
  const [users, ndas, commits, touch] = await Promise.all([db().list('users', { role: 'investor' }), db().list('ndas', { dealId: d.id }), db().list('commits', { dealId: d.id }), db().list('touch')]);
  const seen = new Set([...ndas.map((n) => n.userId), ...commits.map((c) => c.userId), ...touch.filter((t) => t.dealId === d.id).map((t) => t.investorId)]);
  const L = users.filter((p) => !seen.has(p.id) && fitScore(p, d).score >= min);
  for (const p of L) await sendDealTo(u, d, p.id, `Hi ${p.name.split(' ')[0]}, ${d.company} fits what you're looking for: ${d.tagline || d.sector}. Worth a look?`, 3);
  return `Sent to ${L.length} investor${L.length === 1 ? '' : 's'} and logged follow-ups.`;
});
export const takeOnInvestor = act(['irm'], async (fd, u) => {
  const inv = must(await db().get('users', id(fd, 'investorId')));
  if (inv.role !== 'investor') throw new FormError('Not an investor.');
  await db().patch('users', inv.id, { irmId: u.id });
  return `${inv.name} is now in your book.`;
});
export const setCommission = act(['irm'], async (fd, u) => {
  const c = must(await db().get('commits', id(fd)));
  const me = must(await db().get('users', u.id));
  await db().patch('users', u.id, { commStatus: { ...(me.commStatus ?? {}), [c.id]: oneOf(fd, 'status', ['Due', 'Invoiced', 'Paid'] as const) } });
});

/* ---------------- support ---------------- */
export const createTicket = act(null, async (fd, u) => {
  await db().put('tickets', { id: newId(), userId: u.id, subject: str(fd, 'subject', 160, true), topic: oneOf(fd, 'topic', ['A deal', 'My account', 'Investing and tax relief', 'Payments and fees', 'Something is broken', 'Other'] as const, 'Other'), body: str(fd, 'body', 4000, true), status: 'Open', notes: [], createdAt: nowIso() });
  return 'Sent. The team replies here.';
});
export const ticketAction = act(['irm'], async (fd, u) => {
  const t = must(await db().get('tickets', id(fd)));
  const what = oneOf(fd, 'do', ['reply', 'note', 'assign', 'close', 'reopen'] as const);
  if (what === 'reply') await db().patch('tickets', t.id, { reply: str(fd, 'text', 4000, true), repliedBy: u.id });
  if (what === 'note') await db().patch('tickets', t.id, { notes: [...t.notes, { by: u.id, text: str(fd, 'text', 1000, true), at: nowIso() }] });
  if (what === 'assign') await db().patch('tickets', t.id, { assignee: u.id });
  if (what === 'close') await db().patch('tickets', t.id, { status: 'Closed' });
  if (what === 'reopen') await db().patch('tickets', t.id, { status: 'Open' });
});

/* ---------------- dealmakers ---------------- */
export const createIntro = act(['dealmaker'], async (fd, u) => {
  const email = str(fd, 'email', 254);
  if (email && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email)) throw new FormError('Check the email address.');
  await db().put('intros', { id: newId(), userId: u.id, kind: oneOf(fd, 'kind', ['founder', 'investor'] as const), name: str(fd, 'name', 120, true), company: str(fd, 'company', 120), email, note: str(fd, 'note', 2000), status: 'Submitted', createdAt: nowIso() });
  return 'Introduction sent to the team.';
});
export const requestPayout = act(['dealmaker'], async (fd, u) => {
  const i = must(await db().get('intros', id(fd)));
  if (i.userId !== u.id || !i.commission || i.paid || i.payoutRequestedAt) throw new FormError('Not available.');
  await db().patch('intros', i.id, { payoutRequestedAt: nowIso() });
  await db().put('tickets', { id: newId(), userId: u.id, subject: `Payout request: ${i.company || i.name}`, topic: 'Payments and fees', body: `Please pay my commission of £${i.commission.toLocaleString('en-GB')} for introducing ${i.name}${i.company ? ` (${i.company})` : ''}.`, status: 'New', priority: 'High', due: dueFor('High'), notes: [], thread: [], createdAt: nowIso() });
  return 'Payout requested. The team will confirm.';
});
export const updateIntro = act(['irm'], async (fd) => {
  const i = must(await db().get('intros', id(fd)));
  await db().patch('intros', i.id, { status: oneOf(fd, 'status', ['Submitted', 'Reviewing', 'Listed', 'Raising', 'Closed', 'Declined'] as const), raised: num(fd, 'raised', 0, 1e9) || undefined, commission: num(fd, 'commission', 0, 1e8) || undefined, paid: fd.get('paid') === 'on' });
  return 'Introduction updated.';
});

/* ---------------- students ---------------- */
export const toggleLesson = act(null, async (fd, u) => {
  const course = COURSES.find((c) => c.id === str(fd, 'course', 20));
  if (!course) throw new FormError('Unknown course.');
  const i = num(fd, 'lesson', 0, course.lessons.length - 1);
  const me = must(await db().get('users', u.id));
  const cur = new Set(me.course?.[course.id] ?? []);
  if (cur.has(i)) cur.delete(i); else cur.add(i);
  await db().patch('users', u.id, { course: { ...(me.course ?? {}), [course.id]: [...cur].sort((a, b) => a - b) } });
  if (cur.size === course.lessons.length) return `Course complete: ${course.title}`;
});

/* ---------------- messages ---------------- */
/** Not wrapped in act(): it returns to the same conversation, which act()'s back-link can't hold. */
export async function sendMessage(fd: FormData): Promise<void> {
  const u = await requireUser();
  const toId = id(fd, 'to');
  const back = `/messages?with=${encodeURIComponent(toId)}`;
  try {
    const to = must(await db().get('users', toId), 'That member wasn’t found.');
    const why = await canMessage(u, to);
    if (why) throw new FormError(why);
    if (overLimit(u)) throw new FormError('You’ve sent a lot of messages in the last hour. Try again a little later.');
    await postMessage(u.id, to.id, str(fd, 'text', 4000, true));
  } catch (e) {
    if (e instanceof FormError) redirect(`${back}&error=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath('/messages');
  redirect(back);
}

/* ---------------- deal requests and alerts ---------------- */
function parseRequest(fd: FormData, u: PublicUser, old: DealRequest | null): DealRequest {
  const pick = (k: string, list: readonly string[]) => [...new Set(fd.getAll(k).filter((x): x is string => typeof x === 'string' && list.includes(x)))];
  const r: DealRequest = {
    id: old?.id ?? newId(), userId: old?.userId ?? u.id,
    title: str(fd, 'title', 120) || 'My deal request',
    sectors: pick('sectors', SECTORS), stages: pick('stages', STAGES),
    relief: oneOf(fd, 'relief', ['Any', 'SEIS', 'EIS'] as const, 'Any'),
    ticket: num(fd, 'ticket', 0, 1e8), maxValuation: num(fd, 'maxValuation', 0, 1e11),
    keywords: str(fd, 'keywords', 200), active: old?.active ?? true,
    askTeam: fd.get('askTeam') === 'on',
    createdAt: old?.createdAt ?? nowIso(),
  };
  // A changed request asks the team afresh.
  if (old?.handledAt && !(r.askTeam && !old.askTeam)) Object.assign(r, { handledBy: old.handledBy, handledAt: old.handledAt, teamNote: old.teamNote });
  return r;
}
export const saveRequest = act(['investor'], async (fd, u) => {
  const existing = str(fd, 'id', 120);
  const old = existing ? await db().get('requests', existing) : null;
  if (existing && (!old || old.userId !== u.id)) throw new FormError('Not your request.');
  if (!old && (await db().list('requests', { userId: u.id })).length >= 10) throw new FormError('You can keep up to 10 requests. Delete one first.');
  const r = parseRequest(fd, u, old);
  await db().put('requests', r);
  const now = await markCurrentSeen(r);
  return `${old ? 'Request updated' : 'Request saved'}. ${now ? `${now} deal${now === 1 ? '' : 's'} fit${now === 1 ? 's' : ''} it now.` : 'Nothing fits yet; we\u2019ll alert you when a deal does.'}${r.askTeam ? ' The team will look for this too.' : ''}`;
});
export const toggleRequest = act(['investor'], async (fd, u) => {
  const r = must(await db().get('requests', id(fd)));
  if (r.userId !== u.id) throw new FormError('Not your request.');
  await db().patch('requests', r.id, { active: !r.active });
  if (!r.active) await markCurrentSeen({ ...r, active: true });
  return r.active ? 'Alerts paused.' : 'Alerts back on.';
});
export const deleteRequest = act(['investor'], async (fd, u) => {
  const r = must(await db().get('requests', id(fd)));
  if (r.userId !== u.id) throw new FormError('Not your request.');
  await db().remove('requests', r.id);
  for (const a of await db().list('alerts', { requestId: r.id })) await db().remove('alerts', a.id);
  return 'Request deleted.';
});
export const readAlerts = act(['investor'], async (_fd, u) => {
  for (const a of await db().list('alerts', { userId: u.id, read: false })) await db().patch('alerts', a.id, { read: true });
});
export const handleRequest = act(['irm'], async (fd, u) => {
  const r = must(await db().get('requests', id(fd)));
  await db().patch('requests', r.id, { handledBy: u.id, handledAt: nowIso(), teamNote: str(fd, 'note', 1000) });
  const note = str(fd, 'note', 1000);
  if (note) await postMessage(u.id, r.userId, `About your deal request \u201c${r.title}\u201d: ${note}`);
  return note ? 'Marked as handled and the investor has your note.' : 'Marked as handled.';
});

/* ---------------- investor outreach ---------------- */
export const importProspects = act(['irm'], async (fd, u) => {
  const f = fd.get('file');
  let text = str(fd, 'csv', 2_000_000);
  if (f && typeof f === 'object' && 'text' in f && (f as File).size) {
    if ((f as File).size > 2_000_000) throw new FormError('That file is over 2 MB. Split it and import in parts.');
    text = await (f as File).text();
  }
  if (!text.trim()) throw new FormError('Choose a CSV file or paste the rows.');
  const { rows, skipped, error } = readContacts(text);
  if (error) throw new FormError(error);
  if (!rows.length) throw new FormError('No rows with a valid email address.');
  const source = str(fd, 'source', 80) || 'Import', kind = oneOf(fd, 'kind', PROSPECT_KINDS, 'Other'), mine = fd.get('mine') === 'on';
  const extra = str(fd, 'tags', 200).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);
  const emails = new Map((await db().list('emails')).map((e) => [e.id, e.userId]));
  let added = 0, existing = 0;
  for (const r of rows) {
    const userId = emails.get(r.email);
    const p: Prospect = {
      id: prospectId(r.email), email: r.email, name: r.name, firm: r.firm, title: r.title, phone: r.phone, linkedin: r.linkedin,
      kind: r.kind === 'Other' ? kind : r.kind, source, tags: [...new Set([...r.tags, ...extra])].slice(0, 10),
      stage: userId ? 'Signed up' : 'New', ownerId: mine ? u.id : undefined, sent: 0,
      notes: r.note ? [{ by: u.id, text: r.note, at: nowIso() }] : [], userId, createdAt: nowIso(),
    };
    if (await db().create('prospects', p)) added++; else existing++;
  }
  return `Imported ${added} contact${added === 1 ? '' : 's'}.${existing ? ` ${existing} already in the list.` : ''}${skipped ? ` ${skipped} row${skipped === 1 ? '' : 's'} skipped (no valid email or repeated).` : ''}`;
});
export const addProspect = act(['irm'], async (fd, u) => {
  const email = str(fd, 'email', 254, true).toLowerCase();
  const { rows } = readContacts(`email,name,firm\n"${email.replace(/"/g, '')}","${str(fd, 'name', 120).replace(/"/g, '')}","${str(fd, 'firm', 160).replace(/"/g, '')}"`);
  const r = rows[0];
  if (!r) throw new FormError('Add a valid email.');
  const userId = (await db().get('emails', r.email))?.userId;
  const ok = await db().create('prospects', { id: prospectId(r.email), email: r.email, name: r.name, firm: r.firm, title: '', phone: '', linkedin: link(fd, 'linkedin'),
    kind: oneOf(fd, 'kind', PROSPECT_KINDS, 'Other'), source: str(fd, 'source', 80) || 'Added by hand', tags: [], stage: userId ? 'Signed up' : 'New', ownerId: u.id, sent: 0, notes: [], userId, createdAt: nowIso() });
  if (!ok) throw new FormError(`${r.email} is already in the list.`);
  return `Added ${r.name}.`;
});
const mustProspect = async (fd: FormData) => must(await db().get('prospects', id(fd)), 'Contact not found');
export const updateProspect = act(['irm'], async (fd, u) => {
  const p = await mustProspect(fd);
  const fields: Partial<Prospect> = {};
  if (fd.has('stage')) { const st = oneOf(fd, 'stage', PROSPECT_STAGES); if (st !== p.stage) Object.assign(fields, { stage: st, lastTouch: nowIso() }); }
  if (fd.has('next')) fields.next = day(fd, 'next') || undefined;
  if (fd.has('kind')) fields.kind = oneOf(fd, 'kind', PROSPECT_KINDS, p.kind);
  if (fd.has('owner')) { const o = str(fd, 'owner', 120); fields.ownerId = o === 'me' ? u.id : o === 'none' ? undefined : p.ownerId; }
  const note = str(fd, 'note', 1000);
  if (note) fields.notes = [...p.notes, { by: u.id, text: note, at: nowIso() }].slice(-30);
  await db().patch('prospects', p.id, fields);
  return note ? 'Note added.' : 'Saved.';
});
/** Records an outreach email as sent: moves New to Contacted and sets the next follow-up. */
export const markSent = act(['irm'], async (fd, u) => {
  const p = await mustProspect(fd);
  const days = [2, 4, 7, 14].includes(num(fd, 'days', 0, 30)) ? num(fd, 'days', 0, 30) : 4;
  await db().patch('prospects', p.id, { sent: p.sent + 1, stage: p.stage === 'New' ? 'Contacted' : p.stage, lastTouch: nowIso(), next: addDays(today(), days), ownerId: p.ownerId ?? u.id });
  return `Logged. Follow up with ${p.name.split(' ')[0]} on ${addDays(today(), days)}.`;
});
export const bulkProspects = act(['irm'], async (fd, u) => {
  const ids = [...new Set(fd.getAll('ids').filter((x): x is string => typeof x === 'string' && /^p_[a-f0-9]{32}$/.test(x)))].slice(0, 500);
  if (!ids.length) throw new FormError('Tick at least one contact.');
  const what = oneOf(fd, 'do', ['assign', 'stage', 'sent', 'delete'] as const);
  const st = what === 'stage' ? oneOf(fd, 'stage', PROSPECT_STAGES) : null;
  let n = 0;
  for (const pid of ids) {
    const p = await db().get('prospects', pid);
    if (!p) continue;
    n++;
    if (what === 'assign') await db().patch('prospects', pid, { ownerId: u.id });
    else if (what === 'stage') await db().patch('prospects', pid, { stage: st!, lastTouch: nowIso() });
    else if (what === 'sent') await db().patch('prospects', pid, { sent: p.sent + 1, stage: p.stage === 'New' ? 'Contacted' : p.stage, lastTouch: nowIso(), next: addDays(today(), 4), ownerId: p.ownerId ?? u.id });
    else await db().remove('prospects', pid);
  }
  return { assign: `${n} assigned to you.`, stage: `${n} moved to ${st}.`, sent: `${n} logged as emailed. Follow-ups set for 4 days' time.`, delete: `${n} deleted.` }[what];
});
export const saveTemplate = act(['irm'], async (fd, u) => {
  const existing = str(fd, 'id', 120);
  const old = existing ? await db().get('templates', existing) : null;
  if (existing && !old) throw new FormError('Template not found.');
  await db().put('templates', { id: old?.id ?? newId(), name: str(fd, 'name', 80, true), subject: str(fd, 'subject', 200, true), body: str(fd, 'body', 5000, true), createdBy: old?.createdBy ?? u.id, createdAt: old?.createdAt ?? nowIso() });
  return 'Template saved.';
});
export const deleteTemplate = act(['irm'], async (fd) => {
  await db().remove('templates', id(fd));
  return 'Template deleted.';
});

/* ---------------- list-style tools (lib/modules.ts) ---------------- */
async function parseRecord(fd: FormData, m: Module, u: PublicUser, old: Rec | null): Promise<Rec['data']> {
  const data: Rec['data'] = { ...(old?.data ?? {}) };
  for (const f of m.fields) {
    if (f.teamOnly && u.role !== 'irm') continue;
    let v: string | number | boolean = '';
    switch (f.type) {
      case 'text': v = str(fd, f.k, 300); break;
      case 'long': v = str(fd, f.k, 5000); break;
      case 'money': case 'number': v = str(fd, f.k, 30) === '' ? '' : num(fd, f.k, 0, 1e11); break;
      case 'date': v = day(fd, f.k); break;
      case 'datetime': { const x = str(fd, f.k, 16); v = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x) ? x : ''; break; }
      case 'select': v = f.options!.includes(str(fd, f.k, 100)) ? str(fd, f.k, 100) : ''; break;
      case 'url': v = link(fd, f.k); break;
      case 'bool': v = fd.get(f.k) === 'on'; break;
      case 'deal': { const x = str(fd, f.k, 120); if (x) { const d = await db().get('deals', x); if (!d || !visibleTo(d, u)) throw new FormError('Pick a deal you can see.'); v = d.id; } break; }
      case 'member': { const x = str(fd, f.k, 120); if (x) { const w = await db().get('users', x); if (!w || (f.roles && !f.roles.includes(w.role))) throw new FormError(`Pick a member for ${f.label.toLowerCase()}.`); v = w.id; } break; }
    }
    if (f.req && (v === '' || v === undefined)) throw new FormError(`Add ${f.label.toLowerCase()}.`);
    data[f.k] = v;
  }
  return data;
}
const recModule = (fd: FormData) => must(MODULE.get(str(fd, 'module', 40)), 'Unknown tool');
export const saveRecord = act(null, async (fd, u) => {
  const m = recModule(fd);
  const existing = str(fd, 'id', 120);
  const old = existing ? await db().get('records', existing) : null;
  if (existing && (!old || old.module !== m.id || !canEdit(old, u))) throw new FormError('You can only change your own entries.');
  if (!old && !canWrite(m, u)) throw new FormError(`Your account can't add to ${m.title}.`);
  const data = await parseRecord(fd, m, u, old);
  const at = nowIso();
  await db().put('records', { id: old?.id ?? newId(), module: m.id, userId: old?.userId ?? u.id, data, createdAt: old?.createdAt ?? at, updatedAt: at });
  return old ? 'Saved.' : `${m.noun[0]!.toUpperCase()}${m.noun.slice(1)} added.`;
});
export const deleteRecord = act(null, async (fd, u) => {
  const r = must(await db().get('records', id(fd)));
  if (!canEdit(r, u)) throw new FormError('You can only delete your own entries.');
  await db().remove('records', r.id);
  return 'Deleted.';
});
export const bookRecord = act(null, async (fd, u) => {
  const r = must(await db().get('records', id(fd)));
  const m = must(MODULE.get(r.module));
  if (!m.bookable?.includes(u.role) || r.userId === u.id) throw new FormError('You can’t book this.');
  if (r.data.bookedBy) throw new FormError('Someone has just booked this.');
  await db().patch('records', r.id, { data: { ...r.data, bookedBy: u.id }, updatedAt: nowIso() });
  await postMessage(u.id, r.userId, `I've booked your ${m.noun}: ${String(r.data.topic ?? m.title)} (${String(r.data.when ?? '').replace('T', ' ')}).`);
  return 'Booked. The host has been told.';
});
export const cancelBooking = act(null, async (fd, u) => {
  const r = must(await db().get('records', id(fd)));
  if (r.data.bookedBy !== u.id && !canEdit(r, u)) throw new FormError('Not your booking.');
  const { bookedBy: _b, ...rest } = r.data;
  await db().patch('records', r.id, { data: rest, updatedAt: nowIso() });
  return 'Booking cancelled.';
});

/* ---------------- deal extras: readiness, tax status, visibility, memo, later rounds ---------------- */
export const setReadiness = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  const readiness: Record<string, number> = {}, readinessNotes: Record<string, string> = {};
  for (const a of READY_AREAS) { readiness[a] = num(fd, `s_${a}`, 0, 5); const note = str(fd, `n_${a}`, 300); if (note) readinessNotes[a] = note; }
  await db().patch('deals', d.id, { readiness, readinessNotes });
  const total = Object.values(readiness).reduce((x, y) => x + y, 0);
  await postMessage(u.id, d.founderId, `Your Investor Ready™ score for ${d.company} is ${total}/40.${total >= READY_PASS ? ' You have earned the Investor Ready™ mark.' : ' See your fix list on the deal page.'}`);
  return `Scored ${total}/40.${total >= READY_PASS ? ' Investor Ready™.' : ''}`;
});
export const setDealExtras = act(['founder', 'irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  const fields: Partial<Deal> = { video: link(fd, 'video') || undefined };
  const aa = oneOf(fd, 'aa', AA_STATUSES, d.aa ?? 'Not started');
  if (aa !== d.aa) Object.assign(fields, { aa, aaUpdatedAt: nowIso() });
  if (fields.video && !embedUrl(fields.video)) throw new FormError('Use a YouTube, Vimeo or Loom link for the video.');
  if (u.role === 'irm') Object.assign(fields, { lead: str(fd, 'lead', 120) || undefined, leadAmount: num(fd, 'leadAmount', 0, 1e9) || undefined, private: fd.get('private') === 'on', featured: fd.get('featured') === 'on' });
  await db().patch('deals', d.id, fields);
  return 'Saved.';
});
export const inviteToDeal = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  const inv = must(await db().get('users', id(fd, 'investorId')));
  if (inv.role !== 'investor') throw new FormError('Only investors can be invited.');
  const invited = fd.get('remove') ? (d.invited ?? []).filter((x) => x !== inv.id) : [...new Set([...(d.invited ?? []), inv.id])];
  await db().patch('deals', d.id, { invited });
  if (!fd.get('remove')) await postMessage(u.id, inv.id, `You've been invited to a private round: ${d.company}.\n\n/deals/${d.id}`);
  return fd.get('remove') ? `${inv.name} removed.` : `${inv.name} invited and told.`;
});
export const recordRound = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  const valuation = num(fd, 'valuation', 1, 1e12), date = day(fd, 'date') || today();
  const rounds = [...(d.rounds ?? []), { date, valuation, note: str(fd, 'note', 200) }].sort((a, b) => a.date.localeCompare(b.date));
  await db().patch('deals', d.id, { rounds });
  const holders = [...new Set((await db().list('commits', { dealId: d.id, type: 'hard' })).map((c) => c.userId))];
  for (const h of holders) await postMessage(u.id, h, `${d.company} has raised again at a £${valuation.toLocaleString('en-GB')} valuation. Your portfolio value has been updated.`);
  return `Round recorded. ${holders.length} holder${holders.length === 1 ? '' : 's'} told.`;
});
export const saveMemo = act(['irm', 'founder'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  if (u.role === 'founder' && (await db().get('memos', d.id))?.signedAt) throw new FormError('The memo is signed off. Ask the team to change it.');
  const sections: Record<string, string> = {};
  for (const k of MEMO_SECTIONS) sections[k] = str(fd, `m_${k}`, 6000);
  const old = await db().get('memos', d.id);
  const changed = !old || MEMO_SECTIONS.some((k) => (old.sections[k] ?? '') !== sections[k]);
  await db().put('memos', { id: d.id, dealId: d.id, sections, analystId: changed ? undefined : old?.analystId, signedAt: changed ? undefined : old?.signedAt, updatedAt: nowIso() });
  return changed && old?.signedAt ? 'Saved. The memo changed, so it needs signing off again.' : 'Memo saved.';
});
export const signMemo = act(['irm'], async (fd, u) => {
  const m = must(await db().get('memos', id(fd, 'dealId')), 'Write the memo first.');
  if (MEMO_SECTIONS.some((k) => !(m.sections[k] ?? '').trim())) throw new FormError('Fill in every section before signing off.');
  await db().patch('memos', m.id, { analystId: u.id, signedAt: nowIso() });
  return 'Signed off. Investors who signed the NDA can read it.';
});

/* ---------------- events and deal nights ---------------- */
export const saveEvent = act(['irm'], async (fd, u) => {
  const existing = str(fd, 'id', 120);
  const old = existing ? await db().get('events', existing) : null;
  if (existing && !old) throw new FormError('Event not found.');
  const starts = str(fd, 'starts', 16);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(starts)) throw new FormError('Add a date and time.');
  const deals = new Set((await db().list('deals')).map((d) => d.id));
  const ev = { id: old?.id ?? newId(), title: str(fd, 'title', 160, true), starts, place: str(fd, 'place', 200), online: link(fd, 'online'), capacity: num(fd, 'capacity', 0, 10000), about: str(fd, 'about', 4000),
    dealIds: fd.getAll('dealIds').filter((x): x is string => typeof x === 'string' && deals.has(x)).slice(0, 8), guests: old?.guests ?? [], createdBy: old?.createdBy ?? u.id, createdAt: old?.createdAt ?? nowIso(), followedUp: old?.followedUp };
  await db().put('events', ev);
  if (!old) redirect(withMsg(`/events/${ev.id}`, 'ok', 'Event created. Add guests below.'));
  return 'Saved.';
});
export const deleteEvent = act(['irm'], async (fd) => {
  const ev = must(await db().get('events', id(fd)));
  for (const r of await db().list('rsvps', { eventId: ev.id })) await db().remove('rsvps', r.id);
  await db().remove('events', ev.id);
  redirect(withMsg('/events', 'ok', 'Event deleted.'));
});
export const rsvp = act(null, async (fd, u) => {
  const ev = must(await db().get('events', id(fd)));
  if (ev.starts < new Date().toISOString().slice(0, 16)) throw new FormError('This event has already started.');
  const key = `${ev.id}_${u.id}`;
  if (fd.get('cancel')) { await db().remove('rsvps', key); return 'You are no longer going.'; }
  const going = (await db().list('rsvps', { eventId: ev.id, status: 'Going' })).length + ev.guests.length;
  const status = ev.capacity && going >= ev.capacity ? 'Waitlist' : 'Going';
  if (!(await db().create('rsvps', { id: key, eventId: ev.id, userId: u.id, status, checkedIn: false, createdAt: nowIso() }))) throw new FormError('You have already replied.');
  return status === 'Going' ? 'You are going. It is in your calendar.' : 'The event is full, so you are on the waitlist.';
});
export const addGuest = act(['irm'], async (fd) => {
  const ev = must(await db().get('events', id(fd)));
  const email = str(fd, 'email', 254, true).toLowerCase();
  if (!/^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i.test(email)) throw new FormError('Add a valid email.');
  if (ev.guests.some((g) => g.email === email)) throw new FormError('Already on the guest list.');
  const p = await db().get('prospects', prospectId(email));
  await db().patch('events', ev.id, { guests: [...ev.guests, { email, name: str(fd, 'name', 120) || p?.name || email.split('@')[0]!, checkedIn: false }] });
  return 'Guest added.';
});
export const checkIn = act(['irm'], async (fd) => {
  const ev = must(await db().get('events', id(fd)));
  const who = str(fd, 'who', 300, true);
  if (who.startsWith('u:')) { const r = must(await db().get('rsvps', `${ev.id}_${who.slice(2)}`)); await db().patch('rsvps', r.id, { checkedIn: !r.checkedIn }); }
  else await db().patch('events', ev.id, { guests: ev.guests.map((g) => (g.email === who.slice(2) ? { ...g, checkedIn: !g.checkedIn } : g)) });
});
/** After the night: a follow-up for every member and outreach contact who came. */
export const followUpEvent = act(['irm'], async (fd, u) => {
  const ev = must(await db().get('events', id(fd)));
  if (ev.followedUp) throw new FormError('Follow-ups are already set for this event.');
  const came = (await db().list('rsvps', { eventId: ev.id })).filter((r) => r.checkedIn);
  const at = nowIso(), next = addDays(today(), 1);
  let n = 0;
  for (const r of came) { const m = await db().get('users', r.userId); if (m?.role === 'investor') { await db().put('touch', { id: newId(), irmId: u.id, investorId: m.id, kind: 'Event', note: `Came to ${ev.title}`, next, done: false, createdAt: at }); n++; } }
  for (const g of ev.guests.filter((x) => x.checkedIn)) { const p = await db().get('prospects', prospectId(g.email)); if (p) { await db().patch('prospects', p.id, { next, stage: p.stage === 'New' || p.stage === 'Contacted' ? 'Replied' : p.stage, notes: [...p.notes, { by: u.id, text: `Came to ${ev.title}`, at }].slice(-30) }); n++; } }
  await db().patch('events', ev.id, { followedUp: true });
  return `${n} follow-up${n === 1 ? '' : 's'} set for tomorrow.`;
});

/* ---------------- team: member management ---------------- */
export const manageUser = act(['irm'], async (fd, u) => {
  const t = must(await db().get('users', id(fd)));
  if (t.id === u.id) throw new FormError('You can’t change your own account here.');
  const what = oneOf(fd, 'do', ['suspend', 'restore', 'role', 'irm'] as const);
  await audit(u.id, what === 'irm' ? 'Assigned a relationship manager' : what === 'role' ? 'Changed a role' : what === 'suspend' ? 'Suspended a member' : 'Restored a member', t.id, t.email);
  if (what === 'suspend') { if (t.role === 'irm') throw new FormError('Team accounts are managed with TEAM_EMAILS.'); await db().patch('users', t.id, { suspended: true }); for (const s of await db().list('sessions', { userId: t.id })) await db().remove('sessions', s.id); return `${t.name} is suspended and signed out.`; }
  if (what === 'restore') { await db().patch('users', t.id, { suspended: false }); return `${t.name} can sign in again.`; }
  if (what === 'irm') { if (t.role !== 'investor') throw new FormError('Only investors have a relationship manager.'); const irm = str(fd, 'irmId', 120); const m = irm ? await db().get('users', irm) : null; if (irm && m?.role !== 'irm') throw new FormError('Pick a team member.'); await db().patch('users', t.id, { irmId: m?.id }); return 'Relationship manager updated.'; }
  if (t.role === 'irm') throw new FormError('Team accounts are managed with TEAM_EMAILS.');
  const role = oneOf(fd, 'role', SELF_SERVE_ROLES);
  await db().patch('users', t.id, { role });
  return `${t.name} is now a ${role}.`;
});

/* ---------------- investor onboarding: identity, appropriateness, cooling-off ---------------- */
export const startIdentity = act(['investor'], async (_fd, u) => {
  if (u.kyc?.status === 'verified') return 'Your identity is already verified.';
  if (identityProvider() === 'stripe') {
    const s = await startStripeCheck(u.id, u.email).catch((e: unknown) => { throw new FormError(e instanceof Error ? e.message : 'Could not start the check.'); });
    await db().patch('users', u.id, { kyc: { status: 'pending', provider: 'stripe', ref: s.ref, at: nowIso() } });
    redirect(s.url);
  }
  await db().patch('users', u.id, { kyc: { status: 'pending', provider: 'manual', at: nowIso() } });
  return 'Thanks. The team will book a short video call to check your ID.';
});
export const verifyIdentity = act(['irm'], async (fd, u) => {
  const target = must(await db().get('users', id(fd, 'userId')));
  const status = oneOf(fd, 'result', ['verified', 'failed'] as const);
  await db().patch('users', target.id, { kyc: { status, provider: target.kyc?.provider ?? 'manual', ref: target.kyc?.ref, at: nowIso(), note: str(fd, 'note', 200) || undefined } });
  await audit(u.id, status === 'verified' ? 'Verified an ID' : 'Marked an ID check as failed', target.id, target.email);
  await sendEmail({ to: target.email, userId: target.id, kind: status === 'verified' ? 'ID verified' : 'ID check failed', subject: status === 'verified' ? 'Your ID is verified' : 'We couldn’t verify your ID yet', lines: [`Hi ${target.name.split(' ')[0]},`, status === 'verified' ? 'Thanks, your identity is verified. That’s one step done on getting set up to invest.' : 'We couldn’t verify your identity from the check. The team will be in touch, or you can try again from Get set up.'], button: { label: 'Get set up', url: mailLink('/onboarding') } });
  return status === 'verified' ? `${target.name} is verified.` : `${target.name} marked as not verified.`;
});
export const submitQuiz = act(['investor'], async (fd, u) => {
  if (u.quiz?.passedAt) return 'You have already passed.';
  const wait = nextAttemptAt(u);
  if (wait) throw new FormError(`You can try again after ${new Date(wait).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' })}.`);
  const answers: Record<string, number> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith('q_') && typeof v === 'string' && /^[0-3]$/.test(v)) answers[k.slice(2)] = Number(v);
  const r = scoreQuiz(answers);
  if (!r) throw new FormError('Answer every question.');
  const pass = r.score >= QUIZ_PASS, at = nowIso();
  const attempts = [...(u.quiz?.attempts ?? []), { at, score: r.score, of: r.of, wrong: r.wrong.map((q) => q.id) }];
  await db().patch('users', u.id, { quiz: { attempts, passedAt: pass ? at : undefined } });
  if (!pass) throw new FormError(`You got ${r.score} of ${r.of}. Read the notes below and try again.`);
  return `Passed: ${r.score} of ${r.of}.`;
});
export const requestOffers = act(['investor'], async (fd, u) => {
  if (fd.get('understand') !== 'on') throw new FormError('Tick the box to confirm you have read the warning.');
  if (!u.offerRequestedAt) await db().patch('users', u.id, { offerRequestedAt: nowIso() });
  return 'Your 24 hours have started. You can finish the other steps meanwhile.';
});
export const confirmOffers = act(['investor'], async (_fd, u) => {
  const o = onboarding(u);
  if (!o.requested) throw new FormError('Start the 24 hours first.');
  if (!o.cooled) throw new FormError('The 24 hours are not up yet.');
  await db().patch('users', u.id, { offerConfirmedAt: nowIso() });
  return o.status && o.identity && o.quiz ? 'All set. The marketplace is open to you.' : 'Confirmed. Finish the remaining steps to open the marketplace.';
});

/* ---------------- partner firms ---------------- */
export const setPartnerShare = act(['investor', 'founder'], async (fd, u) => {
  if (!u.partnerId) throw new FormError('You did not join through a partner firm.');
  const on = fd.get('share') === 'on';
  await db().patch('users', u.id, { sharePartner: on });
  return on ? 'Your firm can now see your Dealflo investments.' : 'Your firm can no longer see your investments.';
});
export const savePartnerFirm = act(['partner'], async (fd, u) => {
  await db().patch('users', u.id, { partnerType: oneOf(fd, 'partnerType', PARTNER_TYPES), org: str(fd, 'org', 160, true) });
  return 'Firm details saved.';
});
export const addPartnerFee = act(['irm'], async (fd) => {
  const p = must(await db().get('users', id(fd, 'partnerId')));
  if (p.role !== 'partner') throw new FormError('That member is not a partner firm.');
  await db().put('partnerFees', { id: newId(), partnerId: p.id, text: str(fd, 'text', 160, true), amount: num(fd, 'amount', 1, 1e7), status: 'Due', createdAt: nowIso() });
  return `Fee added for ${p.org || p.name}.`;
});
export const markPartnerFeePaid = act(['irm'], async (fd) => {
  const f = must(await db().get('partnerFees', id(fd)));
  await db().patch('partnerFees', f.id, { status: 'Paid', paidAt: nowIso() });
  return 'Marked as paid.';
});

/* ---------------- R&D tax relief and grants ---------------- */
export const saveRnd = act(['founder'], async (fd, u) => {
  const spend = num(fd, 'spend', 0, 1e9), total = num(fd, 'total', 0, 1e10);
  if (total && spend > total) throw new FormError('R&D spend can’t be more than total spend.');
  const lossMaking = fd.get('lossMaking') === 'yes';
  const e = rndEstimate(spend, total, lossMaking);
  const grantName = str(fd, 'grantName', 120), grantAmount = num(fd, 'grantAmount', 0, 1e9), matchNeeded = num(fd, 'matchNeeded', 0, 1e9);
  const key = `rnd_${u.id}`, old = await db().get('rnd', key), now = nowIso();
  const wantsHelp = fd.get('wantsHelp') === 'on', share = fd.get('share') === 'on';
  await db().put('rnd', {
    id: key, founderId: u.id, company: str(fd, 'company', 120, true), periodEnd: day(fd, 'periodEnd') || (() => { throw new FormError('Add the date your accounting period ends.'); })(), firstClaim: fd.get('firstClaim') === 'yes',
    spend, total, lossMaking, estimate: Math.round(spend * e.rate), scheme: e.scheme,
    grant: grantName || grantAmount || matchNeeded ? { name: grantName, amount: grantAmount, matchNeeded } : undefined,
    wantsHelp, share, partnerId: wantsHelp && share ? old?.partnerId : undefined,
    status: old?.status && wantsHelp ? old.status : 'Open', createdAt: old?.createdAt ?? now, updatedAt: now,
  });
  return 'Saved.';
});
export const takeRndCase = act(['partner'], async (fd, u) => {
  if (u.partnerType !== 'R&D and grants') throw new FormError('Only R&D and grants firms can take cases.');
  const c = must(await db().get('rnd', id(fd)));
  if (!c.share || !c.wantsHelp) throw new FormError('This founder has not asked for help.');
  if (c.partnerId && c.partnerId !== u.id) throw new FormError('Another firm is already helping.');
  await db().patch('rnd', c.id, { partnerId: u.id, status: 'With a partner', updatedAt: nowIso() });
  await postMessage(u.id, c.founderId, `${u.org || u.name} will help with your R&D claim. We’ll be in touch to book a call.`);
  return `You’re now helping ${c.company}.`;
});
export const setRndStatus = act(['partner', 'founder', 'irm'], async (fd, u) => {
  const c = must(await db().get('rnd', id(fd)));
  if (!(u.role === 'irm' || c.founderId === u.id || c.partnerId === u.id)) throw new FormError('Not your case.');
  if (fd.get('release') === '1') { await db().patch('rnd', c.id, { partnerId: undefined, status: 'Open', updatedAt: nowIso() }); return 'Released.'; }
  await db().patch('rnd', c.id, { status: oneOf(fd, 'status', RND_STATUSES), updatedAt: nowIso() });
  return 'Status updated.';
});

/* ---------------- accounting software ---------------- */
export const syncLedger = act(['founder'], async (_fd, u) => {
  const n = await ledgerSync(u.id).catch((e: unknown) => { throw new FormError(e instanceof Error ? e.message : 'Sync failed.'); });
  return `Synced ${n} months into your Financials.`;
});
export const disconnectLedger = act(['founder'], async (_fd, u) => {
  await db().patch('users', u.id, { ledger: undefined });
  return 'Disconnected. Your past figures stay in Financials.';
});

/* ---------------- syndicates (run by dealmakers) ---------------- */
const mySyndicate = async (sid: string, u: PublicUser) => {
  const s = must(await db().get('syndicates', sid));
  if (s.leadId !== u.id && u.role !== 'irm') throw new FormError('Only the lead can do that.');
  return s;
};
export const createSyndicate = act(['dealmaker'], async (fd, u) => {
  await db().put('syndicates', {
    id: newId(), leadId: u.id, name: str(fd, 'name', 80, true), thesis: str(fd, 'thesis', 600, true),
    carry: (() => { const c = Number(str(fd, 'carry', 6)); if (!(c >= 0 && c <= 20)) throw new FormError('The lead’s share of carry must be between 0% and 20%.'); return c; })(), minTicket: num(fd, 'minTicket', 0, 1e7), status: 'Pending', members: [], applicants: [], picks: {}, createdAt: nowIso(),
  });
  return 'Syndicate created. The team will review it before investors can join.';
});
export const reviewSyndicate = act(['irm'], async (fd) => {
  const s = must(await db().get('syndicates', id(fd)));
  await db().patch('syndicates', s.id, { status: oneOf(fd, 'status', ['Approved', 'Closed', 'Pending'] as const) });
  return 'Syndicate updated.';
});
export const joinSyndicate = act(['investor'], async (fd, u) => {
  const s = must(await db().get('syndicates', id(fd)));
  if (s.status !== 'Approved') throw new FormError('This syndicate is not open.');
  if (fd.get('leave') === '1') { await db().patch('syndicates', s.id, { members: s.members.filter((m) => m !== u.id), applicants: s.applicants.filter((m) => m !== u.id) }); return 'You have left the syndicate.'; }
  if (!onboarded(u)) throw new FormError('Finish getting set up first.');
  if (s.members.includes(u.id) || s.applicants.includes(u.id)) return 'Already requested.';
  await db().patch('syndicates', s.id, { applicants: [...s.applicants, u.id] });
  return 'Request sent to the lead.';
});
export const decideApplicant = act(['dealmaker', 'irm'], async (fd, u) => {
  const s = await mySyndicate(id(fd), u), who = id(fd, 'userId');
  if (!s.applicants.includes(who)) throw new FormError('No such request.');
  const yes = fd.get('decision') === 'accept';
  await db().patch('syndicates', s.id, { applicants: s.applicants.filter((x) => x !== who), members: yes ? [...s.members, who] : s.members });
  return yes ? 'Member added.' : 'Request declined.';
});
export const pickDeal = act(['dealmaker', 'irm'], async (fd, u) => {
  const s = await mySyndicate(id(fd), u);
  if (s.status !== 'Approved') throw new FormError('The team needs to approve the syndicate first.');
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!isOpen(d) || d.private) throw new FormError('Pick a live, public deal.');
  if (fd.get('remove') === '1') { const { [d.id]: _gone, ...rest } = s.picks; await db().patch('syndicates', s.id, { picks: rest }); return 'Removed.'; }
  const note = str(fd, 'note', 600, true);
  await db().patch('syndicates', s.id, { picks: { ...s.picks, [d.id]: note } });
  for (const m of s.members) await postMessage(u.id, m, `${s.name}: I’m backing ${d.company}. ${note} See it at /deals/${d.id}`);
  return `${d.company} added. ${s.members.length} member${s.members.length === 1 ? '' : 's'} told.`;
});
