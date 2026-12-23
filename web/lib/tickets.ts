// Requests to the team: status, reply-by times and who picks them up. Pure functions.
import type { PRIORITIES, Ticket, TicketStatus } from './db/types';

export const ticketStatus = (t: Ticket): TicketStatus => (t.status === 'Open' ? (t.reply ? 'Waiting on member' : 'New') : t.status === 'Closed' ? 'Done' : t.status);
export const isOpenTicket = (t: Ticket) => ticketStatus(t) !== 'Done';

/** Reply-by times: urgent 4 working hours, high 1 working day, normal 2 working days. Weekends don't count. */
export function dueFor(priority: (typeof PRIORITIES)[number] = 'Normal', from = new Date()): string {
  const d = new Date(from);
  const skipWeekend = () => { while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1); };
  if (priority === 'Urgent') { d.setUTCHours(d.getUTCHours() + 4); skipWeekend(); return d.toISOString(); }
  let days = priority === 'High' ? 1 : 2;
  while (days > 0) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) days--; }
  return d.toISOString();
}
/** Some requests matter more by nature: a broken site, or money. */
export const defaultPriority = (topic: string): (typeof PRIORITIES)[number] => (topic === 'Something is broken' ? 'High' : topic === 'Payments and fees' ? 'High' : 'Normal');

/** The team member with the fewest open requests (ties: the one who joined first). */
export function pickAssignee(team: { id: string; createdAt: string }[], tickets: Ticket[]): string | undefined {
  if (!team.length) return undefined;
  const load = new Map(team.map((m) => [m.id, 0]));
  for (const t of tickets) if (t.assignee && isOpenTicket(t) && load.has(t.assignee)) load.set(t.assignee, load.get(t.assignee)! + 1);
  return [...team].sort((a, b) => load.get(a.id)! - load.get(b.id)! || a.createdAt.localeCompare(b.createdAt))[0]!.id;
}
export const overdue = (t: Ticket, now = Date.now()) => isOpenTicket(t) && ticketStatus(t) !== 'Waiting on member' && !!t.due && new Date(t.due).getTime() < now;
/** The whole conversation in order, including the first-version single reply. */
export function conversation(t: Ticket): { by: string; text: string; at: string; team: boolean }[] {
  const first = { by: t.userId, text: t.body, at: t.createdAt, team: false };
  const legacy = t.reply ? [{ by: t.repliedBy ?? '', text: t.reply, at: t.updatedAt ?? t.createdAt, team: true }] : [];
  return [first, ...legacy, ...(t.thread ?? [])];
}
/** Reply-by times as UK clock time, e.g. Thu 24 Dec, 16:09 */
export const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }) : '—');
