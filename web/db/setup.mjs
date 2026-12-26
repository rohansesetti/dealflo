// Creates Dealflo's tables. Usage: DATABASE_URL=... npm run db:setup   (safe to run again)
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const raw = process.env.DATABASE_URL;
if (!raw) { console.error('Set DATABASE_URL first.'); process.exit(1); }
const url = new URL(raw), local = ['localhost', '127.0.0.1', ''].includes(url.hostname) || url.searchParams.has('host');
url.searchParams.delete('sslmode');
const ca = process.env.DATABASE_CA?.replace(/\\n/g, '\n');
const db = new pg.Client({ connectionString: url.toString(), ssl: local ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) } });
await db.connect();
await db.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
await db.end();
console.log('Tables are ready.');
