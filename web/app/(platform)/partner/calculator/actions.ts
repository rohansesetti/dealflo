'use server';
import { randomUUID } from 'node:crypto';
import { db, nowIso } from '@/lib/db';
import { act, must } from '@/lib/act';
import { FormError, id, str } from '@/lib/form';
import { cleanInput } from '@/lib/reliefPlan';
import { partnerMay } from '@/lib/nav';

const allowed = (u: { role: string; partnerType?: string }) => u.role === 'irm' || partnerMay(u, '/partner/calculator');

/** Saves a client plan to come back to. Only the firm that saved it can see it. */
export const savePlan = act(['partner', 'irm'], async (fd, u) => {
  let raw: unknown;
  try { raw = JSON.parse(str(fd, 'json', 20000)); } catch { throw new FormError('Couldn’t save that plan.'); }
  const input = cleanInput(raw);
  const name = str(fd, 'name', 80) || input.client || 'Untitled plan';
  const existing = str(fd, 'planId', 60);
  const old = existing && /^[\w-]+$/.test(existing) ? await db().get('records', existing) : null;
  const rid = old && old.userId === u.id && old.module === 'relief-plan' ? old.id : randomUUID();
  await db().put('records', { id: rid, module: 'relief-plan', userId: u.id, data: { name, json: JSON.stringify(input) }, createdAt: old?.createdAt ?? nowIso(), updatedAt: nowIso() });
  return `Saved “${name}”.`;
}, allowed);

export const deletePlan = act(['partner', 'irm'], async (fd, u) => {
  const r = must(await db().get('records', id(fd)));
  if (r.userId !== u.id || r.module !== 'relief-plan') throw new FormError('Not found');
  await db().remove('records', r.id);
  return 'Plan deleted.';
}, allowed);
