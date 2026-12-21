import 'server-only';
import { db, type PublicUser, type User } from './db';
import { store } from './store';
import type { Snap } from './domain';
import { today } from './format';
import { OPEN } from './outreach';
import type { Activity } from './points';

const pub = (u: User): PublicUser => { const { passwordHash: _omit, ...rest } = u; return rest; };

/** Everything the dashboard rules need for one member. Small-scale loading: swap for targeted queries with a real database. */
export async function snapshot(me: PublicUser): Promise<Snap> {
  const d = db();
  const [users, deals, commits, ndas, questions, docs, views, touch, tickets, intros, tasks] = await Promise.all([
    d.list('users'), d.list('deals'), d.list('commits'), d.list('ndas'), d.list('questions'), d.list('docs'), d.list('views'),
    me.role === 'irm' ? d.list('touch') : Promise.resolve([]),
    me.role === 'irm' ? d.list('tickets') : d.list('tickets', { userId: me.id }),
    me.role === 'irm' ? d.list('intros') : d.list('intros', { userId: me.id }),
    d.list('tasks', { userId: me.id }),
  ]);
  const applicationsNew = me.role === 'irm' ? (await store().listApplications()).filter((a) => a.status === 'New').length : 0;
  const alerts = me.role === 'investor' ? await d.list('alerts', { userId: me.id, read: false }) : [];
  const askingTeam = me.role === 'irm' ? (await d.list('requests', { active: true })).filter((r) => r.askTeam && !r.handledAt) : [];
  let outreachDue = 0;
  if (me.role === 'irm') { const t = today(); outreachDue = (await d.list('prospects')).filter((p) => OPEN.includes(p.stage) && p.next && p.next <= t && (!p.ownerId || p.ownerId === me.id)).length; }
  return { me, users: users.map(pub), deals, commits, ndas, questions, docs, views, touch, tickets, intros, tasks, applicationsNew, alerts, askingTeam, outreachDue };
}

export async function usersById(): Promise<Map<string, PublicUser>> {
  return new Map((await db().list('users')).map((u) => [u.id, pub(u)]));
}

/** Everything the points rules need. */
export async function activity(): Promise<Activity> {
  const d = db();
  const [ndas, commits, intros, records, requests, updates, questions, users] = await Promise.all([d.list('ndas'), d.list('commits'), d.list('intros'), d.list('records'), d.list('requests'), d.list('updates'), d.list('questions'), usersById()]);
  return { ndas, commits, intros, records, requests, updates, questions, users: [...users.values()] };
}
