// Development store: keeps everything in memory and mirrors it to .data/dealflo.json so restarts keep data.
// Not for production: it is one file on one server. Swap in a real database adapter before launch.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SlotTakenError, type Application, type Store } from './types';
import type { SlotKey } from '../slots';

interface Shape {
  applications: Record<string, Application>;
  slots: Record<SlotKey, string>; // slot -> application id
}

const FILE = path.join(process.cwd(), '.data', 'dealflo.json');

export class MemoryStore implements Store {
  private data: Shape = { applications: {}, slots: {} };
  private loaded: Promise<void> | null = null;
  private queue: Promise<void> = Promise.resolve();

  private load(): Promise<void> {
    if (!this.loaded) {
      this.loaded = fs
        .readFile(FILE, 'utf8')
        .then((s) => {
          const parsed = JSON.parse(s) as Shape;
          if (parsed && typeof parsed === 'object') this.data = { applications: parsed.applications ?? {}, slots: parsed.slots ?? {} };
        })
        .catch(() => undefined);
    }
    return this.loaded;
  }

  /** Runs changes one at a time, so two bookings can never take the same slot. */
  private change<T>(fn: () => T): Promise<T> {
    const run = this.queue.then(async () => {
      await this.load();
      const out = fn();
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(this.data, null, 2), { mode: 0o600 });
      return out;
    });
    this.queue = run.then(() => undefined, () => undefined);
    return run;
  }

  async createApplication(app: Application): Promise<void> {
    await this.change(() => {
      this.data.applications[app.id] = app;
    });
  }

  async getApplication(id: string): Promise<Application | null> {
    await this.load();
    return this.data.applications[id] ?? null;
  }

  async listApplications(): Promise<Application[]> {
    await this.load();
    return Object.values(this.data.applications).sort((a, b) => (a.slot ?? '9').localeCompare(b.slot ?? '9') || b.createdAt.localeCompare(a.createdAt));
  }

  async takenSlots(): Promise<SlotKey[]> {
    await this.load();
    return Object.keys(this.data.slots);
  }

  async bookSlot(applicationId: string, slot: SlotKey): Promise<void> {
    await this.change(() => {
      const app = this.data.applications[applicationId];
      if (!app) throw new Error('Application not found');
      const holder = this.data.slots[slot];
      if (holder && holder !== applicationId) throw new SlotTakenError();
      if (app.slot && app.slot !== slot) delete this.data.slots[app.slot];
      this.data.slots[slot] = applicationId;
      app.slot = slot;
      app.updatedAt = new Date().toISOString();
    });
  }

  async updateApplication(id: string, fields: Partial<Pick<Application, 'status' | 'meetLink'>>): Promise<Application | null> {
    return this.change(() => {
      const app = this.data.applications[id];
      if (!app) return null;
      Object.assign(app, fields, { updatedAt: new Date().toISOString() });
      return app;
    });
  }
}
