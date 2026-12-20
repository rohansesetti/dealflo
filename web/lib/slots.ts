// Intro-call slots. All times are UK time (Europe/London), whatever the visitor's own time zone.

export const CALL_MINUTES = 20;
export const SLOT_TIMES = ['10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'] as const;
export const DAYS_AHEAD = 10;

// England and Wales bank holidays. Add new years here.
const UK_BANK_HOLIDAYS = new Set([
  '2026-12-25', '2026-12-28',
  '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28',
  '2028-01-03',
]);

/** A slot key is a UK wall-clock time: "2026-12-22T10:30". */
export type SlotKey = string;
const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function ukToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
}

/** The next working days (no weekends or bank holidays), starting tomorrow. */
export function bookableDays(now: Date = new Date(), count: number = DAYS_AHEAD): string[] {
  const [y, m, d] = ukToday(now).split('-').map(Number) as [number, number, number];
  let t = Date.UTC(y, m - 1, d, 12);
  const out: string[] = [];
  while (out.length < count) {
    t += 86_400_000;
    const day = new Date(t);
    const iso = day.toISOString().slice(0, 10);
    const wd = day.getUTCDay();
    if (wd !== 0 && wd !== 6 && !UK_BANK_HOLIDAYS.has(iso)) out.push(iso);
  }
  return out;
}

export function allSlots(now: Date = new Date()): SlotKey[] {
  return bookableDays(now).flatMap((day) => SLOT_TIMES.map((t) => `${day}T${t}`));
}

/** True only for a slot we actually offer right now. Never trust a slot sent by the browser without this. */
export function isOfferedSlot(key: unknown, now: Date = new Date()): key is SlotKey {
  return typeof key === 'string' && SLOT_RE.test(key) && allSlots(now).includes(key);
}

/** Converts a UK wall-clock slot to the exact moment in time (handles GMT and BST). */
export function slotToDate(key: SlotKey): Date {
  const [ds, tm] = key.split('T') as [string, string];
  const [y, m, d] = ds.split('-').map(Number) as [number, number, number];
  const [h, mi] = tm.split(':').map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const [gh, gm] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(guess))
    .split(':')
    .map(Number) as [number, number];
  return new Date(guess - (gh * 60 + gm - (h * 60 + mi)) * 60_000);
}

export function slotLabel(key: SlotKey): string {
  const day = new Date(`${key.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return `${day}, ${key.slice(11)} UK time`;
}

export function dayLabel(day: string): { weekday: string; date: string } {
  const d = new Date(`${day}T12:00:00Z`);
  return {
    weekday: d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
    date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  };
}

export function googleCalendarLink(key: SlotKey): string {
  const start = slotToDate(key);
  const end = new Date(start.getTime() + CALL_MINUTES * 60_000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Dealflo intro call',
    dates: `${f(start)}/${f(end)}`,
    details: 'Intro call with the Dealflo team. We will email you the Google Meet link before the call.',
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
