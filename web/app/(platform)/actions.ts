'use server';
// Every change a member can make. Each action checks who is signed in, what their role allows,
// and validates every field before writing. Errors and confirmations come back as a short message on the page.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { requireUser } from '@/lib/auth';
import { db, nowIso, DEAL_STATUSES, DOC_FOLDERS, RELIEFS, SECTORS, STAGES, INVESTOR_CATEGORIES, type PublicUser, type Role, type Deal, type Commit } from '@/lib/db';
import { FormError, str, num, oneOf, link, day, id, lines } from '@/lib/form';
import { fitScore, isOpen } from '@/lib/domain';
import { COURSES } from '@/lib/courses';
import { addDays, today } from '@/lib/format';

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
const certified = (u: PublicUser) => u.role === 'irm' || !!u.investorCertifiedAt;

/* ---------------- profile ---------------- */
export const saveProfile = act(null, async (fd, u) => {
  const fields: Record<string, unknown> = { name: str(fd, 'name', 120, true), org: str(fd, 'org', 160) };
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
  if (!old) redirect(withMsg(`/my-deals/${deal.id}`, 'ok', deal.status === 'review' ? 'Submitted for review.' : 'Deal saved.'));
  return 'Saved.';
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
  for (const d of deals) await db().put('deals', d);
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
  return 'Answer posted.';
});
export const sendUpdate = act(['founder', 'irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!owns(d, u)) throw new FormError('Not your deal.');
  const title = str(fd, 'title', 200, true), body = str(fd, 'body', 4000, true);
  const to = [...new Set((await db().list('ndas', { dealId: d.id })).map((n) => n.userId))].filter((x) => x !== u.id);
  if (!to.length) throw new FormError('Nobody has signed the NDA yet.');
  const at = nowIso();
  for (const t of to) await db().put('messages', { id: newId(), from: u.id, to: t, text: `${d.company} update: ${title}\n\n${body}`, createdAt: at });
  await db().put('updates', { id: newId(), dealId: d.id, userId: u.id, title, body, sentTo: to.length, createdAt: at });
  return `Update sent to ${to.length} investor${to.length === 1 ? '' : 's'}.`;
});
export const setClosingStep = act(['irm'], async (fd) => {
  const c = must(await db().get('commits', id(fd)));
  const step = oneOf(fd, 'step', ['funds', 'cert'] as const);
  await db().patch('commits', c.id, { [step]: fd.get('value') === 'on' } as Partial<Commit>);
});

/* ---------------- deals: investors ---------------- */
export const signNda = act(['investor', 'irm'], async (fd, u) => {
  if (!certified(u)) throw new FormError('Confirm your investor status first, on your profile.');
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
  if (!certified(u)) throw new FormError('Confirm your investor status first.');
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
  await db().put('messages', { id: newId(), from: u.id, to: investorId, text: `${text}\n\n/deals/${d.id}`, createdAt: at });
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
  await db().put('tickets', { id: newId(), userId: u.id, subject: `Payout request: ${i.company || i.name}`, topic: 'Payments and fees', body: `Please pay my commission of £${i.commission.toLocaleString('en-GB')} for introducing ${i.name}${i.company ? ` (${i.company})` : ''}.`, status: 'Open', notes: [], createdAt: nowIso() });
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
export const sendMessage = act(null, async (fd, u) => {
  const to = must(await db().get('users', id(fd, 'to')));
  await db().put('messages', { id: newId(), from: u.id, to: to.id, text: str(fd, 'text', 4000, true), createdAt: nowIso() });
});
