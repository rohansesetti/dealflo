import 'server-only';
import { MemoryStore } from './memory';
import { PostgresStore } from './postgres';
import type { Store } from './types';

export * from './types';

// Pick the backend with DEALFLO_STORE. To add one: write a class that implements Store
// (e.g. lib/store/postgres.ts using db/schema.sql) and add a case below.
function create(): Store {
  const kind = process.env.DEALFLO_STORE ?? 'memory';
  switch (kind) {
    case 'memory':
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MEMORY_STORE !== 'true') {
        throw new Error('DEALFLO_STORE=memory is for development only. Set DEALFLO_STORE=postgres and DATABASE_URL.');
      }
      return new MemoryStore();
    case 'postgres':
      return new PostgresStore();
    default:
      throw new Error(`Unknown DEALFLO_STORE "${kind}". Add an adapter in lib/store.`);
  }
}

const g = globalThis as unknown as { __dealfloStore?: Store };
export function store(): Store {
  g.__dealfloStore ??= create();
  return g.__dealfloStore;
}
