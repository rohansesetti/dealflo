// One connection pool for the whole server, shared by both Postgres stores.
import { Pool } from 'pg';

const g = globalThis as unknown as { __dealfloPool?: Pool };
export function pool(): Pool {
  if (g.__dealfloPool) return g.__dealfloPool;
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error('DEALFLO_STORE=postgres needs DATABASE_URL.');
  const url = new URL(raw);
  const local = ['localhost', '127.0.0.1', '::1', ''].includes(url.hostname) || url.searchParams.has('host');
  url.searchParams.delete('sslmode'); // set below, so the certificate is always checked
  const p = new Pool({
    connectionString: url.toString(), max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000,
    ssl: local ? false : { rejectUnauthorized: true, ...(process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA.replace(/\\n/g, '\n') } : {}) },
  });
  p.on('error', (e) => console.error('Database connection dropped:', e.message)); // the pool reconnects by itself
  return (g.__dealfloPool = p);
}
