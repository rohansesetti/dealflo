'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { BOOK_EVENT } from './BookButton';
import { CALL_MINUTES, SLOT_TIMES, dayLabel, googleCalendarLink, slotLabel } from '@/lib/slots';
import { INVESTOR_TYPES, ROLES, STAGES, TICKETS, type Role } from '@/lib/validation';

type Step = 'form' | 'pick' | 'done';
type Saved = { id: string; token: string; slot?: string };
const KEY = 'dealflo-booking';
const ROLE_LABEL: Record<Role, string> = { founder: "I'm raising", investor: "I'm investing", dealmaker: 'I make introductions' };

function loadSaved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    return s && typeof s.id === 'string' && typeof s.token === 'string' ? s : null;
  } catch {
    return null;
  }
}
function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: booking still works for this visit */
  }
}

export function BookingDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>('form');
  const [role, setRole] = useState<Role>('founder');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [slots, setSlots] = useState<{ days: string[]; free: Set<string> } | null>(null);
  const [day, setDay] = useState('');

  const loadSlots = useCallback(async () => {
    setSlots(null);
    const r = await fetch('/api/slots', { cache: 'no-store' });
    const j = (await r.json()) as { days: string[]; free: string[] };
    const free = new Set(j.free);
    setSlots({ days: j.days, free });
    setDay((d) => (d && j.days.includes(d) ? d : j.days.find((x) => SLOT_TIMES.some((t) => free.has(`${x}T${t}`))) ?? j.days[0] ?? ''));
  }, []);

  useEffect(() => {
    const open = (e: Event) => {
      const r = (e as CustomEvent<{ role?: Role }>).detail?.role;
      const s = loadSaved();
      setSaved(s);
      setErrors({});
      setAlert('');
      if (r) setRole(r);
      if (s?.slot && !r) setStep('done');
      else setStep('form');
      ref.current?.showModal();
    };
    window.addEventListener(BOOK_EVENT, open);
    return () => window.removeEventListener(BOOK_EVENT, open);
  }, []);

  const close = () => ref.current?.close();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; // React clears currentTarget after the first await
    setBusy(true);
    setAlert('');
    const fd = new FormData(form);
    const body: Record<string, unknown> = Object.fromEntries(fd.entries());
    body.consent = fd.get('consent') === 'on';
    try {
      const r = await fetch('/api/intake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = (await r.json()) as { id?: string; token?: string; errors?: Record<string, string>; error?: string };
      if (r.status === 422 && j.errors) {
        setErrors(j.errors);
        const first = Object.keys(j.errors)[0];
        if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
        return;
      }
      if (!r.ok || !j.id || !j.token) {
        setAlert(j.error ?? 'Something went wrong. Please try again.');
        return;
      }
      const s = { id: j.id, token: j.token };
      save(s);
      setSaved(s);
      setErrors({});
      setStep('pick');
      void loadSlots();
    } catch {
      setAlert('Could not reach Dealflo. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function book(slot: string) {
    if (!saved) return;
    setBusy(true);
    setAlert('');
    try {
      const r = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: saved.id, token: saved.token, slot }) });
      const j = (await r.json()) as { slot?: string; error?: string };
      if (!r.ok || !j.slot) {
        setAlert(j.error ?? 'Could not book that time.');
        void loadSlots();
        return;
      }
      const s = { ...saved, slot: j.slot };
      save(s);
      setSaved(s);
      setStep('done');
    } catch {
      setAlert('Could not reach Dealflo. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => (errors[k] ? <span className="bk-err" id={`err-${k}`}>{errors[k]}</span> : null);
  const field = (name: string, label: string, opts: { type?: string; ph?: string; full?: boolean; area?: boolean; required?: boolean; select?: readonly string[] } = {}) => (
    <label className={`bk-f${opts.full ? ' bk-full' : ''}`}>
      {label}
      {opts.select ? (
        <select name={name}>{opts.select.map((o) => <option key={o}>{o}</option>)}</select>
      ) : opts.area ? (
        <textarea name={name} placeholder={opts.ph} maxLength={2000} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `err-${name}` : undefined} />
      ) : (
        <input name={name} type={opts.type ?? 'text'} placeholder={opts.ph} required={opts.required} maxLength={500} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `err-${name}` : undefined} />
      )}
      {err(name)}
    </label>
  );

  return (
    <dialog ref={ref} className="bk-dlg" aria-labelledby="bk-title" onClick={(e) => e.target === ref.current && close()}>
      <div className="bk-in">
        {step === 'form' && (
          <>
            <h2 id="bk-title">Book an intro call</h2>
            <p className="bk-note">Step 1 of 2 · Send us your material first. We read it before we meet.</p>
            {alert && <p className="bk-alert" role="alert">{alert}</p>}
            <form className="bk-form" onSubmit={submit} noValidate>
              <fieldset className="bk-roles bk-full">
                <legend className="sr">I am</legend>
                {ROLES.map((r) => (
                  <label key={r}><input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} /><span>{ROLE_LABEL[r]}</span></label>
                ))}
              </fieldset>
              {field('name', 'Your name', { required: true })}
              {field('email', 'Work email', { type: 'email', required: true })}
              {field('org', 'Company or firm')}
              {field('website', 'Website', { type: 'url', ph: 'https://' })}
              {field('linkedin', 'LinkedIn', { type: 'url', ph: 'https://linkedin.com/in/…', full: true })}
              {role === 'founder' && (
                <>
                  {field('stage', 'Stage', { select: STAGES })}
                  {field('sector', 'Sector', { ph: 'e.g. Fintech' })}
                  {field('raising', 'Raising', { ph: 'e.g. £500k, SEIS' })}
                  {field('deck', 'Pitch deck link', { type: 'url', ph: 'https://', required: true })}
                  {field('model', 'Financial model link (optional)', { type: 'url', ph: 'https://', full: true })}
                  {field('summary', 'The company in two or three sentences', { area: true, full: true })}
                </>
              )}
              {role === 'investor' && (
                <>
                  {field('itype', 'You invest as', { select: INVESTOR_TYPES })}
                  {field('ticket', 'Typical cheque', { select: TICKETS })}
                  {field('focus', 'Sectors you like', { ph: 'e.g. B2B software, climate', full: true })}
                  {field('looking', "What you're looking for", { area: true, full: true })}
                </>
              )}
              {role === 'dealmaker' && (
                <>
                  {field('network', "Who's in your network", { area: true, full: true, ph: 'Founders, investors, sectors, regions' })}
                  {field('dealsNow', 'Deals you could introduce now (optional)', { area: true, full: true })}
                </>
              )}
              <div className="bk-hp" aria-hidden="true"><label>Company URL<input name="company_url" tabIndex={-1} autoComplete="off" /></label></div>
              <p className="bk-note bk-full">Share links from Google Drive, DocSend, Dropbox or Notion, set so anyone with the link can view.</p>
              <label className="bk-ok bk-full"><input type="checkbox" name="consent" /><span>Dealflo can review this material and contact me about it.</span></label>
              {err('consent')}
              <div className="bk-row bk-full">
                <button className="bk-btn g" disabled={busy}>{busy ? 'Sending…' : 'Next: pick a time →'}</button>
                <button type="button" className="bk-btn" onClick={close}>Cancel</button>
              </div>
            </form>
          </>
        )}

        {step === 'pick' && (
          <>
            <h2 id="bk-title">Pick a time</h2>
            <p className="bk-note">Step 2 of 2 · {CALL_MINUTES} minutes on Google Meet. Times are UK time.</p>
            {alert && <p className="bk-alert" role="alert">{alert}</p>}
            {!slots ? (
              <p className="bk-note">Loading times…</p>
            ) : (
              <>
                <div className="bk-days" role="tablist" aria-label="Day">
                  {slots.days.map((d) => {
                    const free = SLOT_TIMES.filter((t) => slots.free.has(`${d}T${t}`)).length;
                    const l = dayLabel(d);
                    return (
                      <button key={d} role="tab" aria-selected={d === day} disabled={!free} onClick={() => setDay(d)}>
                        <span>{l.weekday}</span><b>{l.date}</b><small>{free ? `${free} free` : 'Full'}</small>
                      </button>
                    );
                  })}
                </div>
                <div className="bk-slots" role="group" aria-label="Times">
                  {SLOT_TIMES.map((t) => {
                    const k = `${day}T${t}`;
                    const ok = slots.free.has(k) || saved?.slot === k;
                    return <button key={k} disabled={!ok || busy} onClick={() => void book(k)} aria-label={ok ? `${t}` : `${t}, taken`}>{t}</button>;
                  })}
                </div>
              </>
            )}
            <div className="bk-row"><button className="bk-btn" onClick={() => setStep('form')}>← Back</button><button className="bk-btn" onClick={close}>Close</button></div>
          </>
        )}

        {step === 'done' && saved?.slot && (
          <>
            <h2 id="bk-title">You&apos;re booked</h2>
            <p style={{ margin: 0, fontSize: 17 }}><b>{slotLabel(saved.slot)}</b></p>
            <p className="bk-note">{CALL_MINUTES} minutes on Google Meet. We&apos;ll read your material and email you the Meet link before the call.</p>
            <div className="bk-row">
              <a className="bk-btn" href={googleCalendarLink(saved.slot)} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
              <button className="bk-btn" onClick={() => { setStep('pick'); void loadSlots(); }}>Change time</button>
              <button className="bk-btn d" onClick={close}>Done</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
