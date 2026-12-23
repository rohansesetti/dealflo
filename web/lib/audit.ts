import 'server-only';
import { randomUUID } from 'node:crypto';
import { db, nowIso } from './db';

/** Records who did what. Never throws. */
export async function audit(by: string, action: string, target?: string, detail?: string): Promise<void> {
  try { await db().put('audit', { id: randomUUID(), by, action, target, detail: detail?.slice(0, 300), at: nowIso() }); } catch { /* the log must not break the action */ }
}
