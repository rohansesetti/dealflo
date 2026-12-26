// Live store for homepage applications and booked calls (db/schema.sql: applications, bookings).
import type { Pool } from 'pg';
import { pool } from '../pg.ts';
import { SlotTakenError, type Application, type Store } from './types.ts';

const FIXED = ['id', 'role', 'name', 'email', 'org', 'website', 'linkedin', 'status', 'createdAt', 'updatedAt', 'tokenHash', 'slot', 'meetLink'];
const SELECT = 'select a.*, b.slot from applications a left join bookings b on b.application_id = a.id';
const read = (r: Record<string, unknown>): Application => ({
  ...(r.details as object), id: r.id, role: r.role, name: r.name, email: r.email, org: r.org, website: r.website, linkedin: r.linkedin, status: r.status,
  createdAt: (r.created_at as Date).toISOString(), updatedAt: (r.updated_at as Date).toISOString(), tokenHash: r.token_hash, slot: r.slot ?? null, meetLink: r.meet_link ?? null,
}) as Application;

export class PostgresStore implements Store {
  private given?: Pool;
  constructor(given?: Pool) { this.given = given; }
  private get q() { return this.given ?? pool(); }

  async createApplication(a: Application): Promise<void> {
    const details = Object.fromEntries(Object.entries(a).filter(([k]) => !FIXED.includes(k)));
    await this.q.query('insert into applications (id, role, name, email, org, website, linkedin, details, status, token_hash, meet_link, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)',
      [a.id, a.role, a.name, a.email, a.org, a.website, a.linkedin, JSON.stringify(details), a.status, a.tokenHash, a.meetLink, a.createdAt, a.updatedAt]);
  }
  async getApplication(id: string): Promise<Application | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = await this.q.query(`${SELECT} where a.id = $1`, [id]);
    return r.rows[0] ? read(r.rows[0]) : null;
  }
  async listApplications(): Promise<Application[]> {
    return (await this.q.query(`${SELECT} order by b.slot nulls last, a.created_at desc`)).rows.map(read);
  }
  async takenSlots(): Promise<string[]> {
    return (await this.q.query('select slot from bookings')).rows.map((r) => r.slot as string);
  }
  async bookSlot(applicationId: string, slot: string): Promise<void> {
    const c = await this.q.connect();
    try {
      await c.query('begin');
      const app = await c.query('select 1 from applications where id = $1 for update', [applicationId]);
      if (!app.rowCount) throw new Error('Application not found');
      await c.query('delete from bookings where application_id = $1', [applicationId]);
      await c.query('insert into bookings (slot, application_id) values ($1, $2)', [slot, applicationId]);
      await c.query('update applications set updated_at = now() where id = $1', [applicationId]);
      await c.query('commit');
    } catch (e) {
      await c.query('rollback');
      // 23505: someone else holds that time. The rollback gives this person their old time back.
      if ((e as { code?: string }).code === '23505') throw new SlotTakenError();
      throw e;
    } finally { c.release(); }
  }
  async updateApplication(id: string, f: Partial<Pick<Application, 'status' | 'meetLink'>>): Promise<Application | null> {
    const r = await this.q.query("update applications set status = coalesce($2, status), meet_link = case when $4 then $3 else meet_link end, updated_at = now() where id = $1", [id, f.status ?? null, f.meetLink ?? null, 'meetLink' in f]);
    return r.rowCount ? this.getApplication(id) : null;
  }
}
