'use server';
// The figures behind a deal page's charts: read from the pitch deck, reviewed by the founder, checked by the team.
import { db, nowIso, type Deal, type PublicUser } from '@/lib/db';
import { act, must } from '@/lib/act';
import { FormError, id, str } from '@/lib/form';
import { factsFromForm, monthsFromCsv } from '@/lib/facts';
import { parseCsv } from '@/lib/outreach';
import { fetchDeck, readDeck } from '@/lib/deck';
import { audit } from '@/lib/audit';
import { rateLimited } from '@/lib/security';

const owned = async (fd: FormData, u: PublicUser): Promise<Deal> => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (u.role !== 'irm' && d.founderId !== u.id) throw new FormError('Not found');
  return d;
};

export const readPitchDeck = act(['founder', 'irm'], async (fd, u) => {
  const d = await owned(fd, u);
  if (rateLimited(u.id, 'deck-reader', 10, 60 * 60_000)) throw new FormError('You’ve read 10 decks in the last hour. Try again later.');
  const file = fd.get('deck'), url = str(fd, 'url', 500);
  let pdf: Uint8Array, name: string;
  try {
    if (file instanceof File && file.size > 0) { pdf = new Uint8Array(await file.arrayBuffer()); name = file.name; }
    else if (url) ({ pdf, name } = await fetchDeck(url));
    else throw new Error('Choose your deck’s PDF, or paste a link to it.');
    const draft = await readDeck(pdf, name);
    await db().patch('deals', d.id, { factsDraft: draft });
    const found = draft.metrics.length + draft.revenue.length + draft.useOfFunds.length + draft.milestones.length + draft.team.length + (draft.market ? 1 : 0);
    return found ? `Read ${name}. Check the figures below, change anything that’s wrong, then publish.` : `Couldn’t find figures in ${name}. Fill them in by hand below.`;
  } catch (e) { throw new FormError(e instanceof Error ? e.message : 'Couldn’t read the deck.'); }
});

export const saveFacts = act(['founder', 'irm'], async (fd, u) => {
  const d = await owned(fd, u);
  if (fd.get('accurate') !== 'on') throw new FormError('Tick the box to confirm the figures are accurate.');
  const f = (k: string, n = 3000) => str(fd, k, n);
  const facts = factsFromForm({ summary: f('summary', 600), problem: f('problem', 400), solution: f('solution', 400), whyNow: f('whyNow', 400), model: f('model', 400), metrics: f('metrics'), revenue: f('revenue'), revenueKind: f('revenueKind', 40), funds: f('funds'), tam: f('tam', 30), sam: f('sam', 30), som: f('som', 30), marketNote: f('marketNote', 160), milestones: f('milestones'), team: f('team'), useAccounts: fd.get('useAccounts') === 'on' }, d.factsDraft ?? d.facts);
  const sum = facts.useOfFunds.reduce((a, r) => a + r.pct, 0);
  if (facts.useOfFunds.length && (sum < 95 || sum > 105)) throw new FormError(`Use of funds adds up to ${sum}%. Make it 100%.`);
  // Changed figures need checking again.
  await db().patch('deals', d.id, { facts: { ...facts, checkedBy: undefined, checkedAt: undefined }, factsDraft: undefined });
  await audit(u.id, 'Updated deal figures', d.id, d.company);
  return 'Published. The Dealflo team will check the figures against your deck.';
});

export const discardDraft = act(['founder', 'irm'], async (fd, u) => {
  const d = await owned(fd, u);
  await db().patch('deals', d.id, { factsDraft: undefined });
  return 'Discarded what the deck reader found.';
});

export const checkFacts = act(['irm'], async (fd, u) => {
  const d = must(await db().get('deals', id(fd, 'dealId')));
  if (!d.facts) throw new FormError('No figures to check yet.');
  await db().patch('deals', d.id, { facts: { ...d.facts, checkedBy: u.id, checkedAt: nowIso() } });
  await audit(u.id, 'Checked deal figures', d.id, d.company);
  return 'Marked as checked. Investors see “Checked by Dealflo”.';
});

/** A spreadsheet (CSV) of monthly revenue, costs and customers goes into the founder's Financials, which feed the monthly chart. */
export const importMonths = act(['founder', 'irm'], async (fd, u) => {
  const d = await owned(fd, u);
  const file = fd.get('sheet');
  if (!(file instanceof File) || !file.size) throw new FormError('Choose a CSV file. In Excel or Google Sheets: File → Download → CSV.');
  if (file.size > 2_000_000) throw new FormError('That file is over 2 MB. Keep it to the monthly totals.');
  const text = await file.text();
  if (/^PK/.test(text)) throw new FormError('That’s an Excel file. Save it as CSV first (File → Save as → CSV).');
  const r = monthsFromCsv(parseCsv(text));
  if (r.error) throw new FormError(r.error);
  if (!r.months.length) throw new FormError('No months found. The month column can look like 2026-03, 03/2026 or Mar 2026.');
  const now = nowIso();
  for (const m of r.months) {
    const rid = `fin_${d.founderId}_${m.month}`, old = await db().get('records', rid);
    await db().put('records', { id: rid, module: 'financials', userId: d.founderId, data: { ...(old?.data ?? {}), month: m.month + '-01', revenue: m.revenue, ...(m.costs != null ? { costs: m.costs } : {}), ...(m.customers != null ? { customers: m.customers } : {}), note: 'From an uploaded spreadsheet' }, createdAt: old?.createdAt ?? now, updatedAt: now });
  }
  await audit(u.id, 'Uploaded monthly figures', d.id, `${r.months.length} months`);
  return `${r.months.length} month${r.months.length === 1 ? '' : 's'} added to Financials${r.skipped ? ` (${r.skipped} row${r.skipped === 1 ? '' : 's'} skipped)` : ''}. Tick “Also show monthly revenue” below to put them on your investor page.`;
});
