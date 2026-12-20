// The storage contract. Every backend (the dev JSON file, Postgres, Supabase, Firebase...) implements this,
// so the rest of the app never changes when the backend does. See db/schema.sql for a Postgres version.

import type { IntakeInput, Status } from '../validation';
import type { SlotKey } from '../slots';

export interface Application extends IntakeInput {
  id: string;
  status: Status;
  createdAt: string; // ISO time
  updatedAt: string;
  /** sha256 of the private token the visitor holds; never store the token itself */
  tokenHash: string;
  slot: SlotKey | null;
  meetLink: string | null;
}

export class SlotTakenError extends Error {
  constructor() {
    super('That time has just been taken.');
  }
}

export interface Store {
  createApplication(app: Application): Promise<void>;
  getApplication(id: string): Promise<Application | null>;
  listApplications(): Promise<Application[]>;
  /** Slots already booked by anyone (no personal data). */
  takenSlots(): Promise<SlotKey[]>;
  /**
   * Books a slot for an application, releasing any slot it held before.
   * Must be atomic: if someone else holds the slot, throw SlotTakenError.
   * In Postgres, a unique index on bookings.slot does this.
   */
  bookSlot(applicationId: string, slot: SlotKey): Promise<void>;
  updateApplication(id: string, fields: Partial<Pick<Application, 'status' | 'meetLink'>>): Promise<Application | null>;
}
