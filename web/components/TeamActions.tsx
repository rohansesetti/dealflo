'use client';
import { useState } from 'react';
import { STATUSES, type Status } from '@/lib/validation';
import { slotLabel } from '@/lib/slots';

export function TeamActions(p: { id: string; status: Status; meetLink: string | null; email: string; name: string; slot: string | null }) {
  const [status, setStatus] = useState(p.status);
  const [meet, setMeet] = useState(p.meetLink ?? '');
  const [draft, setDraft] = useState('');
  const [msg, setMsg] = useState('');

  async function patch(fields: { status?: Status; meetLink?: string }) {
    setMsg('');
    const r = await fetch('/api/team/applications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, ...fields }) });
    const j = (await r.json()) as { error?: string; meetLink?: string | null };
    if (!r.ok) {
      setMsg(j.error ?? 'Could not save.');
      return false;
    }
    if (fields.meetLink !== undefined) setMeet(j.meetLink ?? '');
    return true;
  }

  const mail = meet && p.slot
    ? `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent('Your Dealflo intro call')}&body=${encodeURIComponent(`Hi ${p.name.split(' ')[0]},\n\nThanks for sending your material. Here is the link for our call on ${slotLabel(p.slot)}:\n${meet}\n\nThe Dealflo team`)}`
    : '';

  return (
    <div className="tm-act">
      <label>Status
        <select value={status} onChange={async (e) => { const v = e.target.value as Status; setStatus(v); await patch({ status: v }); }}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      {p.slot && (meet ? (
        <div className="tm-row"><a className="tm-btn g" href={meet} target="_blank" rel="noopener noreferrer">Join call</a><a className="tm-btn" href={mail}>Email them the link</a></div>
      ) : (
        <form className="tm-row" onSubmit={async (e) => { e.preventDefault(); if (await patch({ meetLink: draft })) setDraft(''); }}>
          <input type="url" required placeholder="https://meet.google.com/…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Meeting link" />
          <button className="tm-btn g">Save link</button>
          <a className="tm-btn" href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer">New Meet</a>
        </form>
      ))}
      {msg && <p className="tm-err" role="alert">{msg}</p>}
    </div>
  );
}
