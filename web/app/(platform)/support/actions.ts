'use server';
// The request desk: members ask for something, the team picks it up, replies, and closes it.
import { redirect } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { db, nowIso, PRIORITIES, REQUEST_TYPES, TICKET_STATUSES, type Ticket } from '@/lib/db';
import { act, must } from '@/lib/act';
import { FormError, id, oneOf, str } from '@/lib/form';
import { dueFor, defaultPriority, pickAssignee, ticketStatus } from '@/lib/tickets';
import { sendEmail, link } from '@/lib/email';
import { audit } from '@/lib/audit';

const first = (n: string) => n.split(' ')[0] || n;
const excerpt = (s: string) => (s.length > 600 ? s.slice(0, 600) + '…' : s);

export const createRequest = act(null, async (fd, u) => {
  if (u.role === 'irm') throw new FormError('Team members work requests here; members raise them.');
  const recent = (await db().list('tickets', { userId: u.id })).filter((t) => Date.now() - new Date(t.createdAt).getTime() < 3600_000);
  if (recent.length >= 5) throw new FormError('You’ve sent 5 requests in the last hour. The team will be in touch soon.');
  const topic = oneOf(fd, 'topic', REQUEST_TYPES, 'Other');
  const priority = defaultPriority(topic);
  const team = (await db().list('users', { role: 'irm' })).filter((x) => !x.suspended);
  const assignee = u.role === 'investor' && u.irmId && team.some((t) => t.id === u.irmId) ? u.irmId : pickAssignee(team, await db().list('tickets'));
  const ref = str(fd, 'ref', 60).replace(/[^\w-]/g, '');
  const t: Ticket = { id: randomUUID(), userId: u.id, subject: str(fd, 'subject', 160, true), topic, body: str(fd, 'body', 4000, true), status: 'New', priority, due: dueFor(priority), assignee, notes: [], thread: [], ref: ref || undefined, createdAt: nowIso(), updatedAt: nowIso() };
  await db().put('tickets', t);
  const a = assignee ? team.find((x) => x.id === assignee) : undefined;
  for (const m of a ? [a] : team) await sendEmail({ to: m.email, userId: m.id, kind: 'new request', subject: `New request from ${u.name}: ${t.subject}`, lines: [`${u.name}${u.org ? ` (${u.org})` : ''} asked: ${t.topic}.`, excerpt(t.body), `Reply by ${new Date(t.due!).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}.`], button: { label: 'Open the request', url: link(`/support/${t.id}`) }, footer: 'Sent to the Dealflo team.' });
  await sendEmail({ to: u.email, userId: u.id, kind: 'request received', subject: `We’ve got your request: ${t.subject}`, lines: [`Hi ${first(u.name)},`, `Thanks, your request is with the team${a ? ` (${a.name} is looking after it)` : ''}. We’ll reply on Dealflo and email you when we do.`], button: { label: 'See your request', url: link(`/support/${t.id}`) } });
  redirect(`/support/${t.id}?ok=${encodeURIComponent('Sent. The team will reply here.')}`);
});

export const replyRequest = act(null, async (fd, u) => {
  const t = must(await db().get('tickets', id(fd)));
  const team = u.role === 'irm';
  if (!team && t.userId !== u.id) throw new FormError('Not found');
  const text = str(fd, 'text', 4000, true);
  const status = team ? 'Waiting on member' : 'In progress';
  await db().patch('tickets', t.id, { thread: [...(t.thread ?? []), { by: u.id, text, at: nowIso(), team }], status, updatedAt: nowIso(), doneAt: undefined, assignee: t.assignee ?? (team ? u.id : undefined), ...(team ? {} : { due: dueFor(t.priority) }) });
  if (team) {
    const m = await db().get('users', t.userId);
    if (m) await sendEmail({ to: m.email, userId: m.id, kind: 'request reply', subject: `Reply to your request: ${t.subject}`, lines: [`Hi ${first(m.name)},`, `${u.name} from Dealflo replied:`, excerpt(text)], button: { label: 'Read and reply', url: link(`/support/${t.id}`) } });
    await audit(u.id, 'Replied to a request', t.id, t.subject);
  } else {
    const people = t.assignee ? [await db().get('users', t.assignee)] : await db().list('users', { role: 'irm' });
    for (const m of people) if (m) await sendEmail({ to: m.email, userId: m.id, kind: 'request reply', subject: `${u.name} replied: ${t.subject}`, lines: [excerpt(text)], button: { label: 'Open the request', url: link(`/support/${t.id}`) }, footer: 'Sent to the Dealflo team.' });
  }
  return team ? 'Reply sent. The member gets an email.' : 'Sent.';
});

export const noteRequest = act(['irm'], async (fd, u) => {
  const t = must(await db().get('tickets', id(fd)));
  await db().patch('tickets', t.id, { notes: [...t.notes, { by: u.id, text: str(fd, 'text', 1000, true), at: nowIso() }], updatedAt: nowIso() });
  return 'Note added. Only the team sees it.';
});

export const updateRequest = act(['irm'], async (fd, u) => {
  const t = must(await db().get('tickets', id(fd)));
  const status = oneOf(fd, 'status', TICKET_STATUSES, ticketStatus(t));
  const priority = oneOf(fd, 'priority', PRIORITIES, t.priority ?? 'Normal');
  const who = str(fd, 'assignee', 120);
  const a = who ? await db().get('users', who) : null;
  if (who && a?.role !== 'irm') throw new FormError('Pick a team member.');
  const changes: Partial<Ticket> = { status, priority, assignee: a?.id, updatedAt: nowIso() };
  // A new priority resets the reply-by time from now.
  if (priority !== (t.priority ?? 'Normal')) changes.due = dueFor(priority);
  if (status === 'Done' && ticketStatus(t) !== 'Done') changes.doneAt = nowIso();
  if (status !== 'Done') changes.doneAt = undefined;
  await db().patch('tickets', t.id, changes);
  if (a && a.id !== t.assignee && a.id !== u.id) await sendEmail({ to: a.email, userId: a.id, kind: 'request assigned', subject: `${u.name} gave you a request: ${t.subject}`, lines: [`${t.topic}.`, excerpt(t.body)], button: { label: 'Open the request', url: link(`/support/${t.id}`) }, footer: 'Sent to the Dealflo team.' });
  if (status === 'Done' && ticketStatus(t) !== 'Done') {
    const m = await db().get('users', t.userId);
    if (m) await sendEmail({ to: m.email, userId: m.id, kind: 'request done', subject: `Done: ${t.subject}`, lines: [`Hi ${first(m.name)},`, 'The team has marked your request as done. If anything’s still open, reply on the request and it reopens.'], button: { label: 'See the request', url: link(`/support/${t.id}`) } });
  }
  await audit(u.id, 'Updated a request', t.id, `${status}, ${priority}${a ? `, ${a.name}` : ''}`);
  return 'Saved.';
});

/** Members close their own request when they're sorted. */
export const closeMyRequest = act(null, async (fd, u) => {
  const t = must(await db().get('tickets', id(fd)));
  if (t.userId !== u.id) throw new FormError('Not found');
  await db().patch('tickets', t.id, { status: 'Done', doneAt: nowIso(), updatedAt: nowIso() });
  return 'Marked as done. Reply any time to reopen it.';
});
