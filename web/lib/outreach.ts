// Investor outreach: reading contact lists, email templates and links. Pure functions.
import type { Prospect, ProspectStage, Template } from './db/types';
import { PROSPECT_KINDS } from './db/types';

/** Reads CSV text (quoted fields, commas inside quotes, CRLF). Returns rows of cells. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

export interface ImportRow { email: string; name: string; firm: string; title: string; phone: string; linkedin: string; kind: Prospect['kind']; tags: string[]; note: string }

const norm = (h: string) => h.toLowerCase().replace(/[^a-z]/g, '');
const COLS: Record<keyof Omit<ImportRow, 'tags' | 'kind' | 'note'> | 'first' | 'last' | 'kind' | 'tags' | 'note', string[]> = {
  email: ['email', 'emailaddress', 'workemail', 'mail'],
  name: ['name', 'fullname', 'contact', 'contactname'],
  first: ['firstname', 'first', 'givenname', 'forename'],
  last: ['lastname', 'last', 'surname', 'familyname'],
  firm: ['firm', 'company', 'organisation', 'organization', 'fund', 'employer'],
  title: ['title', 'position', 'jobtitle', 'role'],
  phone: ['phone', 'mobile', 'telephone', 'phonenumber'],
  linkedin: ['linkedin', 'url', 'linkedinurl', 'profileurl', 'profile'],
  kind: ['type', 'kind', 'investortype', 'category'],
  tags: ['tags', 'tag', 'labels', 'segment', 'list'],
  note: ['notes', 'note', 'comments'],
};
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;

/** Maps a CSV with any common header names (LinkedIn's connections export included) to contacts.
 *  Skips leading note lines before the header, rows without a valid email, and duplicates within the file. */
export function readContacts(text: string, max = 5000): { rows: ImportRow[]; skipped: number; error?: string } {
  const all = parseCsv(text.replace(/^\uFEFF/, ''));
  const hi = all.findIndex((r) => r.some((c) => COLS.email.includes(norm(c))));
  if (hi < 0) return { rows: [], skipped: 0, error: 'No email column found. Add a header row with an "Email" column.' };
  const head = all[hi]!.map(norm);
  const col = (k: keyof typeof COLS) => head.findIndex((h) => COLS[k].includes(h));
  const ix = Object.fromEntries((Object.keys(COLS) as (keyof typeof COLS)[]).map((k) => [k, col(k)])) as Record<keyof typeof COLS, number>;
  const get = (r: string[], k: keyof typeof COLS) => (ix[k] >= 0 ? (r[ix[k]] ?? '').slice(0, 300) : '');
  const seen = new Set<string>(); const rows: ImportRow[] = []; let skipped = 0;
  for (const r of all.slice(hi + 1)) {
    const email = get(r, 'email').toLowerCase();
    if (!EMAIL_RE.test(email) || seen.has(email)) { skipped++; continue; }
    if (rows.length >= max) { skipped++; continue; }
    seen.add(email);
    const name = get(r, 'name') || [get(r, 'first'), get(r, 'last')].filter(Boolean).join(' ') || email.split('@')[0]!;
    const k = get(r, 'kind').toLowerCase();
    const kind = PROSPECT_KINDS.find((x) => x.toLowerCase() === k || (k && x.toLowerCase().startsWith(k.split(' ')[0]!))) ?? 'Other';
    const li = get(r, 'linkedin');
    rows.push({
      email, name: name.slice(0, 120), firm: get(r, 'firm').slice(0, 160), title: get(r, 'title').slice(0, 120), phone: get(r, 'phone').slice(0, 40),
      linkedin: /^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(li) ? li : '', kind,
      tags: get(r, 'tags').split(/[;|,]/).map((t) => t.trim()).filter(Boolean).slice(0, 8), note: get(r, 'note').slice(0, 1000),
    });
  }
  return { rows, skipped };
}

/** Built-in templates, always available. Merge fields: {first_name} {name} {firm} {my_name} {calculator}. */
export const DEFAULT_TEMPLATES: Template[] = [
  { id: 'tpl-taxyear', name: 'Tax-year-end intro', subject: 'SEIS/EIS deals before 5 April', createdBy: '', createdAt: '',
    body: 'Hi {first_name},\n\nI look after investors at Dealflo. We list UK startups that have been reviewed and written up before investors see them, with SEIS/EIS status shown on every deal.\n\nWith the tax year ending on 5 April, a few of our investors are looking at SEIS/EIS rounds now, including carrying relief back against last year\'s bill. You can see roughly what that could mean for you here: {calculator}\n\nWould a 20-minute call next week be useful?\n\nBest,\n{my_name}' },
  { id: 'tpl-follow', name: 'Follow-up', subject: 'Re: SEIS/EIS deals before 5 April', createdBy: '', createdAt: '',
    body: 'Hi {first_name},\n\nJust following up on my note. Happy to send over the deals we have open at the moment if that\'s easier than a call.\n\nBest,\n{my_name}' },
  { id: 'tpl-night', name: 'Deal night invite', subject: 'Invitation: Dealflo deal night', createdBy: '', createdAt: '',
    body: 'Hi {first_name},\n\nWe\'re hosting a small evening where three or four founders present their rounds to a room of investors. No obligation, and every company has been through our review first.\n\nWould you like a place? Reply and I\'ll send the details.\n\nBest,\n{my_name}' },
];

export function merge(text: string, p: Pick<Prospect, 'name' | 'firm'>, me: { name: string }, calculator: string): string {
  const first = p.name.split(/\s+/)[0] || 'there';
  return text.replace(/\{(first_name|name|firm|my_name|calculator)\}/g, (_, k: string) =>
    k === 'first_name' ? first : k === 'name' ? p.name : k === 'firm' ? p.firm || 'your firm' : k === 'my_name' ? me.name : calculator);
}
export const mailto = (to: string, subject: string, body: string) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const gmail = (to: string, subject: string, body: string) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** Stages that count as "spoken to" for the outreach target. */
export const SPOKEN: ProspectStage[] = ['Replied', 'Call booked', 'Signed up', 'Invested'];
export const OPEN: ProspectStage[] = ['New', 'Contacted', 'Replied', 'Call booked'];
export const OUTREACH_TARGET = 500;
