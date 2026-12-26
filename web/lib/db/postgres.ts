// Live DocStore: every record is one JSON row in platform_docs (db/schema.sql).
// Each method is a single SQL statement, so two requests at once can't half-apply a change.
import type { Pool } from 'pg';
import { pool } from '../pg.ts';
import type { Col, DocStore, Row } from './types';

type Any = Record<string, unknown>;
/** Splits fields into those with a value and those being cleared: { a: 1, b: undefined } sets a and removes b. */
const split = (o: Any) => ({ set: JSON.stringify(o), clear: Object.keys(o).filter((k) => o[k] === undefined) });

export class PostgresDocStore implements DocStore {
  private given?: Pool;
  constructor(given?: Pool) { this.given = given; }
  private get q() { return this.given ?? pool(); }

  async get<K extends Col>(col: K, id: string): Promise<Row<K> | null> {
    const r = await this.q.query('select data from platform_docs where col = $1 and id = $2', [col, id]);
    return (r.rows[0]?.data as Row<K> | undefined) ?? null;
  }
  async list<K extends Col>(col: K, where?: Partial<Row<K>>): Promise<Row<K>[]> {
    const { set, clear } = split((where ?? {}) as Any);
    const r = await this.q.query('select data from platform_docs where col = $1 and data @> $2::jsonb and not data ?| $3::text[] order by seq', [col, set, clear]);
    return r.rows.map((x) => x.data as Row<K>);
  }
  async put<K extends Col>(col: K, row: Row<K>): Promise<void> {
    await this.q.query('insert into platform_docs (col, id, data) values ($1, $2, $3) on conflict (col, id) do update set data = excluded.data, updated_at = now()', [col, (row as { id: string }).id, JSON.stringify(row)]);
  }
  async create<K extends Col>(col: K, row: Row<K>): Promise<boolean> {
    const r = await this.q.query('insert into platform_docs (col, id, data) values ($1, $2, $3) on conflict (col, id) do nothing', [col, (row as { id: string }).id, JSON.stringify(row)]);
    return r.rowCount === 1;
  }
  async patch<K extends Col>(col: K, id: string, fields: Partial<Row<K>>): Promise<Row<K> | null> {
    const { set, clear } = split(fields as Any);
    const r = await this.q.query('update platform_docs set data = (data - $4::text[]) || $3::jsonb, updated_at = now() where col = $1 and id = $2 returning data', [col, id, set, clear]);
    return (r.rows[0]?.data as Row<K> | undefined) ?? null;
  }
  async remove(col: Col, id: string): Promise<void> {
    await this.q.query('delete from platform_docs where col = $1 and id = $2', [col, id]);
  }
}
