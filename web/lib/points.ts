// Points, badges and referral codes, worked out from what members have actually done. Pure functions.
import type { Commit, Intro, Nda, PublicUser, Rec, DealRequest, DealUpdate, Question } from './db/types';

/** Short, stable referral code for a member (FNV-1a hash of their id). */
export function refCode(userId: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) { h ^= userId.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'r' + h.toString(36).padStart(6, '0');
}

export interface Activity { ndas: Nda[]; commits: Commit[]; intros: Intro[]; records: Rec[]; requests: DealRequest[]; updates: DealUpdate[]; questions: Question[]; users: PublicUser[] }
export interface Score { points: number; parts: [string, number][] }

/** What each member has earned. Each line says what it's for, so the total can be checked. */
export function score(u: PublicUser, a: Activity): Score {
  const parts: [string, number][] = [];
  const add = (label: string, count: number, each: number) => { if (count) parts.push([`${label} × ${count}`, count * each]); };
  add('Members you referred', a.users.filter((x) => x.referredBy === u.id).length, 50);
  if (u.role === 'investor') {
    add('NDAs signed', a.ndas.filter((n) => n.userId === u.id).length, 5);
    add('Rounds you committed to', a.commits.filter((c) => c.userId === u.id && c.type === 'hard').length, 50);
    add('Soft-circles', a.commits.filter((c) => c.userId === u.id && c.type === 'soft').length, 10);
    add('Deal requests', a.requests.filter((r) => r.userId === u.id).length, 5);
    add('Questions asked', a.questions.filter((q) => q.userId === u.id).length, 3);
  }
  if (u.role === 'dealmaker') {
    const mine = a.intros.filter((i) => i.userId === u.id);
    add('Introductions', mine.length, 20);
    add('Introductions listed', mine.filter((i) => ['Listed', 'Raising', 'Closed'].includes(i.status)).length, 50);
    add('Rounds closed', mine.filter((i) => i.status === 'Closed').length, 200);
  }
  if (u.role === 'student') {
    add('Lessons finished', Object.values(u.course ?? {}).reduce((x, l) => x + l.length, 0), 5);
    const an = a.records.filter((r) => r.module === 'analyses' && r.userId === u.id);
    add('Deal analyses', an.length, 30);
    add('A grades', an.filter((r) => r.data.grade === 'A').length, 20);
  }
  if (u.role === 'founder') {
    add('Investor updates sent', a.updates.filter((x) => x.userId === u.id).length, 10);
  }
  if (u.role === 'advisor') {
    add('Services listed', a.records.filter((r) => r.module === 'services' && r.userId === u.id).length, 10);
    add('Office-hour slots booked', a.records.filter((r) => (r.module === 'hours' || r.module === 'mentors') && r.userId === u.id && r.data.bookedBy).length, 15);
  }
  add('Posts', a.records.filter((r) => r.module === 'posts' && r.userId === u.id).length, 2);
  return { points: parts.reduce((x, p) => x + p[1], 0), parts };
}

export const TIERS: [string, number][] = [['Bronze', 0], ['Silver', 250], ['Gold', 750], ['Platinum', 2000]];
export const tier = (p: number) => [...TIERS].reverse().find(([, min]) => p >= min)![0];
export const nextTier = (p: number) => TIERS.find(([, min]) => min > p);

export interface Badge { name: string; how: string; got: boolean }
export function badges(u: PublicUser, a: Activity): Badge[] {
  const c = a.commits.filter((x) => x.userId === u.id && x.type === 'hard');
  const refs = a.users.filter((x) => x.referredBy === u.id).length;
  const list: Badge[] = [{ name: 'Connector', how: 'Refer one member', got: refs >= 1 }, { name: 'Ambassador', how: 'Refer ten members', got: refs >= 10 }];
  if (u.role === 'investor') list.push({ name: 'First cheque', how: 'Commit to your first round', got: c.length >= 1 }, { name: 'Portfolio builder', how: 'Commit to five rounds', got: c.length >= 5 }, { name: 'Diligent', how: 'Ask ten founder questions', got: a.questions.filter((q) => q.userId === u.id).length >= 10 });
  if (u.role === 'dealmaker') { const i = a.intros.filter((x) => x.userId === u.id); list.push({ name: 'First introduction', how: 'Make an introduction', got: i.length >= 1 }, { name: 'Closer', how: 'Introduce a round that closes', got: i.some((x) => x.status === 'Closed') }); }
  if (u.role === 'student') { const done = Object.values(u.course ?? {}).reduce((x, l) => x + l.length, 0); list.push({ name: 'Learner', how: 'Finish ten lessons', got: done >= 10 }, { name: 'Analyst', how: 'Get an A on a deal analysis', got: a.records.some((r) => r.module === 'analyses' && r.userId === u.id && r.data.grade === 'A') }); }
  if (u.role === 'founder') list.push({ name: 'Communicator', how: 'Send three investor updates', got: a.updates.filter((x) => x.userId === u.id).length >= 3 });
  return list;
}
