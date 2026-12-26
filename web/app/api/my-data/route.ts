import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { db, nowIso } from '@/lib/db';
import { openText } from '@/lib/messages';

export const dynamic = 'force-dynamic';

// A member's copy of their own data. Leaves out security secrets, the team's private notes and other people's details.
export async function GET() {
  const me = await currentUser();
  if (!me) return new NextResponse('Not allowed', { status: 403 });
  const d = db(), mine = { userId: me.id };
  const { totp: _t, ledger: _l, nudges: _n, irmId: _i, ...account } = me;
  const [commits, ndas, questions, saved, notes, tasks, requests, alerts, rsvps, tickets, sent, got, deals] = await Promise.all([
    d.list('commits', mine), d.list('ndas', mine), d.list('questions', mine), d.list('saved', mine), d.list('notes', mine), d.list('tasks', mine),
    d.list('requests', mine), d.list('alerts', mine), d.list('rsvps', mine), d.list('tickets', mine), d.list('messages', { from: me.id }), d.list('messages', { to: me.id }), d.list('deals', { founderId: me.id })]);
  const messages = [...sent, ...got].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((m) => ({ at: m.createdAt, sentByYou: m.from === me.id, text: openText(m.text) }));
  const requestsToTeam = tickets.map((t) => ({ subject: t.subject, topic: t.topic, body: t.body, status: t.status, createdAt: t.createdAt, conversation: (t.thread ?? []).map((x) => ({ at: x.at, fromTeam: x.team, text: x.text })) }));
  await audit(me.id, 'Downloaded their own data', me.id, me.name);
  const body = { downloadedAt: nowIso(), account, investments: commits, ndas, questions, savedDeals: saved, notes, tasks, dealRequests: requests, alerts, events: rsvps, requestsToTeam, messages, yourDeals: deals };
  return new NextResponse(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="dealflo-my-data-${nowIso().slice(0, 10)}.json"`, 'Cache-Control': 'no-store' } });
}
