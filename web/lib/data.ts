import 'server-only';
import { db, type PublicUser, type User } from './db';
import { store } from './store';
import type { Snap } from './domain';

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
  return { me, users: users.map(pub), deals, commits, ndas, questions, docs, views, touch, tickets, intros, tasks, applicationsNew };
}

export async function usersById(): Promise<Map<string, PublicUser>> {
  return new Map((await db().list('users')).map((u) => [u.id, pub(u)]));
}
