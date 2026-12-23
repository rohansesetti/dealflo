// Development DocStore: everything in memory, mirrored to .data/platform.json (gitignored, owner-only file mode).
// One process, one file: fine for local work, never for production.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Col, DocStore, Row } from './types';

type Data = { [K in Col]?: Record<string, Row<K>> };
const FILE = () => path.join(process.cwd(), '.data', 'platform.json');

export class MemoryDocStore implements DocStore {
  private data: Data = {};
  private loaded: Promise<void> | null = null;
  private queue: Promise<void> = Promise.resolve();

  private load(): Promise<void> {
    this.loaded ??= fs.readFile(FILE(), 'utf8').then((s) => { this.data = JSON.parse(s) as Data; }).catch(() => undefined);
    return this.loaded;
  }
  private table<K extends Col>(col: K): Record<string, Row<K>> {
    return ((this.data[col] as Record<string, Row<K>> | undefined) ?? ((this.data as Record<string, unknown>)[col] = {})) as Record<string, Row<K>>;
  }
  /** Changes run one at a time, so create() is atomic within this process. */
  private change<T>(fn: () => T): Promise<T> {
    const run = this.queue.then(async () => {
      await this.load();
      const out = fn();
      await fs.mkdir(path.dirname(FILE()), { recursive: true });
      await fs.writeFile(FILE(), JSON.stringify(this.data), { mode: 0o600 });
      return out;
    });
    this.queue = run.then(() => undefined, () => undefined);
    return run;
  }
  private clone<T>(v: T): T { return structuredClone(v); }

  async get<K extends Col>(col: K, id: string): Promise<Row<K> | null> {
    await this.load();
    const r = this.table(col)[id];
    return r ? this.clone(r) : null;
  }
  async list<K extends Col>(col: K, where?: Partial<Row<K>>): Promise<Row<K>[]> {
    await this.load();
    const rows = Object.values(this.table(col));
    const keys = where ? (Object.keys(where) as (keyof Row<K>)[]) : [];
    return rows.filter((r) => keys.every((k) => r[k] === where![k])).map((r) => this.clone(r));
  }
  async put<K extends Col>(col: K, row: Row<K>): Promise<void> {
    await this.change(() => { this.table(col)[(row as { id: string }).id] = this.clone(row); });
  }
  async create<K extends Col>(col: K, row: Row<K>): Promise<boolean> {
    return this.change(() => {
      const t = this.table(col);
      const id = (row as { id: string }).id;
      if (t[id]) return false;
      t[id] = this.clone(row);
      return true;
    });
  }
  async patch<K extends Col>(col: K, id: string, fields: Partial<Row<K>>): Promise<Row<K> | null> {
    return this.change(() => {
      const t = this.table(col);
      const cur = t[id];
      if (!cur) return null;
      t[id] = { ...cur, ...this.clone(fields) };
      return this.clone(t[id]!);
    });
  }
  async remove(col: Col, id: string): Promise<void> {
    await this.change(() => { delete (this.table(col) as Record<string, unknown>)[id]; });
  }
}
