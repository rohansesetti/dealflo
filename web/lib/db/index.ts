import 'server-only';
import { MemoryDocStore } from './memory';
import type { DocStore } from './types';

export * from './types';

// Picks the platform's storage backend with DEALFLO_STORE (same switch as lib/store for applications).
// To use a real database, implement DocStore (db/schema.sql has a Postgres table for it) and add a case here.
function create(): DocStore {
  const kind = process.env.DEALFLO_STORE ?? 'memory';
  if (kind === 'memory') {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MEMORY_STORE !== 'true') {
      throw new Error('DEALFLO_STORE=memory is for development only. Add a database adapter before launch.');
    }
    return new MemoryDocStore();
  }
  throw new Error(`Unknown DEALFLO_STORE "${kind}". Add an adapter in lib/db.`);
}

const g = globalThis as unknown as { __dealfloDocs?: DocStore };
export function db(): DocStore {
  g.__dealfloDocs ??= create();
  return g.__dealfloDocs;
}

export const nowIso = (): string => new Date().toISOString();
