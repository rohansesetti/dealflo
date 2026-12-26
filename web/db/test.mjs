// Checks that the Postgres stores behave like the development ones. Uses and then empties TEST_DATABASE_URL: never point it at live data.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chdir } from 'node:process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import pg from 'pg';
import { MemoryDocStore } from '../lib/db/memory.ts';
import { PostgresDocStore } from '../lib/db/postgres.ts';
import { PostgresStore } from '../lib/store/postgres.ts';

if (!process.env.TEST_DATABASE_URL) { console.error('Set TEST_DATABASE_URL to an empty test database.'); process.exit(1); }
const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
if ((await pool.query('select 1 from platform_docs limit 1')).rowCount) { console.error('That database has records in it. Use an empty one.'); process.exit(1); }
chdir(await mkdtemp(`${tmpdir()}/dealflo-test-`));

async function docs(s) {
  const out = [], log = (x) => out.push(JSON.stringify(x));
  log(await s.get('tasks', 'none')); log(await s.patch('tasks', 'none', { done: true }));
  for (const i of [3, 1, 2]) await s.put('tasks', { id: `t${i}`, userId: i === 2 ? 'b' : 'a', text: `It’s "${i}" £5 ☂`, due: '', done: i === 1 });
  log((await s.list('tasks')).map((x) => x.id)); log((await s.list('tasks', { userId: 'a' })).map((x) => x.id)); log((await s.list('tasks', { userId: 'a', done: false })).map((x) => x.id));
  log(Object.entries(JSON.parse(JSON.stringify(await s.patch('tasks', 't1', { text: 'new', due: undefined })))).sort()); log((await s.list('tasks', { due: undefined })).map((x) => x.id));
  log(await s.create('tasks', { id: 't1', userId: 'z' })); log((await s.get('tasks', 't1')).userId);
  await s.put('users', { id: 'u', nudges: { a: '1' }, sectors: ['x'] }); await s.patch('users', 'u', { nudges: { b: '2' } }); log((await s.get('users', 'u')).nudges);
  const race = await Promise.all(Array.from({ length: 20 }, () => s.create('saved', { id: 'one', userId: 'a', dealId: 'd' }))); log(race.filter(Boolean).length);
  await s.remove('tasks', 't1'); log((await s.list('tasks')).map((x) => x.id)); log(await s.list('deals'));
  return out;
}
try {
  assert.deepEqual(await docs(new PostgresDocStore(pool)), await docs(new MemoryDocStore()));
  const st = new PostgresStore(pool), now = new Date().toISOString();
  const app = (n) => ({ id: randomUUID(), role: 'founder', name: n, email: `${n}@example.com`, org: '', website: '', linkedin: '', stage: 'Seed', deck: 'https://example.com', status: 'New', createdAt: now, updatedAt: now, tokenHash: 'h', slot: null, meetLink: null });
  const a = app('a'), b = app('b'); await st.createApplication(a); await st.createApplication(b);
  assert.deepEqual(await st.getApplication(a.id), a);
  await st.bookSlot(a.id, '2027-01-05T10:00'); await st.bookSlot(b.id, '2027-01-05T10:30');
  await assert.rejects(st.bookSlot(b.id, '2027-01-05T10:00'), /just been taken/);
  assert.equal((await st.getApplication(b.id)).slot, '2027-01-05T10:30', 'a failed move keeps the old time');
  await st.bookSlot(a.id, '2027-01-05T11:00'); assert.deepEqual((await st.takenSlots()).sort(), ['2027-01-05T10:30', '2027-01-05T11:00']);
  const many = await Promise.all(Array.from({ length: 8 }, async (_, i) => { const x = app(`r${i}`); await st.createApplication(x); return st.bookSlot(x.id, '2027-01-06T09:00').then(() => 1, () => 0); }));
  assert.equal(many.reduce((x, y) => x + y), 1, 'only one person gets a slot');
  assert.equal((await st.updateApplication(a.id, { status: 'Accepted', meetLink: 'https://meet.example' })).meetLink, 'https://meet.example');
  assert.equal((await st.updateApplication(a.id, { status: 'Reviewing' })).meetLink, 'https://meet.example');
  assert.equal(await st.getApplication('nope'), null);
  console.log('All database checks passed.');
} finally {
  await pool.query('truncate platform_docs, bookings, applications'); await pool.end();
}
