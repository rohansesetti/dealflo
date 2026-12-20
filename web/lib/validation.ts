// Server-side checks for everything a visitor sends. The browser form checks too, but only these count.

export const ROLES = ['founder', 'investor', 'dealmaker'] as const;
export type Role = (typeof ROLES)[number];

export const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Later'] as const;
export const INVESTOR_TYPES = ['Angel', 'Family office', 'VC fund', 'Syndicate lead', 'Other'] as const;
export const TICKETS = ['Under £10k', '£10k–£50k', '£50k–£250k', '£250k+'] as const;
export const STATUSES = ['New', 'Reviewing', 'Accepted', 'Declined'] as const;
export type Status = (typeof STATUSES)[number];

export interface IntakeInput {
  role: Role;
  name: string;
  email: string;
  org: string;
  website: string;
  linkedin: string;
  // founders
  stage?: string;
  sector?: string;
  raising?: string;
  deck?: string;
  model?: string;
  summary?: string;
  // investors
  itype?: string;
  ticket?: string;
  focus?: string;
  looking?: string;
  // dealmakers
  network?: string;
  dealsNow?: string;
}

export type Result<T> = { ok: true; data: T } | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;

function text(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  // strip control characters (keep newlines and tabs), trim, cap length
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

/** Only https links with a real host. Returns '' for anything else. */
export function httpsUrl(v: unknown): string {
  const s = text(v, 500);
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || !u.hostname.includes('.') || u.username || u.password) return '';
    return u.toString();
  } catch {
    return '';
  }
}

function oneOf<T extends readonly string[]>(v: unknown, list: T): T[number] | '' {
  return typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T[number]) : '';
}

export function validateIntake(body: unknown): Result<IntakeInput> {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const role = oneOf(b.role, ROLES);
  if (!role) errors.role = 'Choose founder, investor or dealmaker.';

  const name = text(b.name, 120);
  if (name.length < 2) errors.name = 'Add your name.';

  const email = text(b.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) errors.email = 'Add a valid work email.';

  if (b.consent !== true && b.consent !== 'on') errors.consent = 'Tick the box so we can review your material.';

  const linkField = (key: string, required: boolean, label: string): string => {
    const raw = text(b[key], 500);
    const url = httpsUrl(raw);
    if (raw && !url) errors[key] = `${label} needs to be a full https:// link.`;
    else if (required && !url) errors[key] = `Add a link to your ${label.toLowerCase()}.`;
    return url;
  };

  const data: IntakeInput = {
    role: (role || 'founder') as Role,
    name,
    email,
    org: text(b.org, 160),
    website: linkField('website', false, 'Website'),
    linkedin: linkField('linkedin', false, 'LinkedIn'),
  };

  if (role === 'founder') {
    data.stage = oneOf(b.stage, STAGES) || 'Pre-seed';
    data.sector = text(b.sector, 120);
    data.raising = text(b.raising, 120);
    data.deck = linkField('deck', true, 'Pitch deck');
    data.model = linkField('model', false, 'Financial model');
    data.summary = text(b.summary, 2000);
    if (data.summary.length < 10) errors.summary = 'Tell us about the company in a couple of sentences.';
  } else if (role === 'investor') {
    data.itype = oneOf(b.itype, INVESTOR_TYPES) || 'Other';
    data.ticket = oneOf(b.ticket, TICKETS) || TICKETS[0];
    data.focus = text(b.focus, 300);
    data.looking = text(b.looking, 2000);
    if (data.looking.length < 5) errors.looking = "Tell us what you're looking for.";
  } else if (role === 'dealmaker') {
    data.network = text(b.network, 2000);
    data.dealsNow = text(b.dealsNow, 2000);
    if (data.network.length < 5) errors.network = "Tell us who's in your network.";
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}
