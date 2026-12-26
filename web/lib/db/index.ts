import 'server-only';
import { MemoryDocStore } from './memory';
import { PostgresDocStore } from './postgres';
import type { DocStore } from './types';

export * from './types';

// Picks the platform's storage backend with DEALFLO_STORE (same switch as lib/store for applications).
// The live site uses "postgres" (db/schema.sql). To use something else, implement DocStore and add a case here.
function create(): DocStore {
  const kind = process.env.DEALFLO_STORE ?? 'memory';
  if (kind === 'memory') {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MEMORY_STORE !== 'true') {
      throw new Error('DEALFLO_STORE=memory is for development only. Set DEALFLO_STORE=postgres and DATABASE_URL.');
    }
    return new MemoryDocStore();
  }
  if (kind === 'postgres') return new PostgresDocStore();
  throw new Error(`Unknown DEALFLO_STORE "${kind}". Add an adapter in lib/db.`);
}

const g = globalThis as unknown as { __dealfloDocs?: DocStore };
export function db(): DocStore {
  g.__dealfloDocs ??= create();
  return g.__dealfloDocs;
}

export const nowIso = (): string => new Date().toISOString();
