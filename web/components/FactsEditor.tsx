import type { Deal, PublicUser } from '@/lib/db';
import { factsToForm, REVENUE_KINDS } from '@/lib/facts';
import { fmtDay } from '@/lib/format';
import { Back, Card, Chip, Hidden } from './ui';
import { checkFacts, discardDraft, importMonths, readPitchDeck, saveFacts } from '@/app/(platform)/my-deals/facts';

/** Founder (and team) view: read the pitch deck, review the figures, publish them to the investor page. */
export function FactsEditor({ d, me, reader, months, back }: { d: Deal; me: PublicUser; reader: boolean; months: number; back: string }) {
  const v = factsToForm(d.factsDraft ?? d.facts);
  const ta = (name: keyof typeof v, label: string, help: string, rows = 4) => (
    <label className="f full">{label}<textarea name={name} rows={rows} defaultValue={String(v[name])} spellCheck={false} style={{ fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', fontSize: 13.5 }} /><span className="note" style={{ fontWeight: 400 }}>{help}</span></label>
  );
  return (
    <Card title="Charts on your investor page" id="facts" aside={d.facts ? (d.facts.checkedAt ? <Chip tone="ok">Checked by Dealflo {fmtDay(d.facts.checkedAt)}</Chip> : <Chip tone="gold">Waiting for Dealflo to check</Chip>) : <Chip>Not set up</Chip>}>
      <p className="note" style={{ margin: 0 }}>Investors see your key numbers, revenue, use of funds, market, milestones and team as charts. {reader ? 'Upload your pitch deck and we’ll pull the figures out for you to check, or type them in.' : 'Type the figures in below.'} Only include what your deck and accounts show.</p>
      {reader && <form action={readPitchDeck} className="row" style={{ alignItems: 'flex-end' }}><Back to={back} /><Hidden name="dealId" value={d.id} />
        <label className="f" style={{ flex: '1 1 220px' }}>Pitch deck (PDF, up to 25 MB)<input type="file" name="deck" accept="application/pdf" /></label>
        <label className="f" style={{ flex: '1 1 220px' }}>or a link to it<input name="url" type="url" placeholder="https://dropbox.com/… or drive.google.com/…" /></label>
        <button className="btn sm">Read my deck</button></form>}
      <form action={importMonths} className="row" style={{ alignItems: 'flex-end' }}><Back to={back} /><Hidden name="dealId" value={d.id} />
        <label className="f" style={{ flex: '1 1 320px' }}>Monthly figures from a spreadsheet (CSV)<input type="file" name="sheet" accept=".csv,text/csv" /><span className="note" style={{ fontWeight: 400 }}>Columns: Month, Revenue, and optionally Costs and Customers. Or connect Xero or QuickBooks under Accounting software.</span></label>
        <button className="btn sm o">Add the months</button></form>
      {d.factsDraft && <div className="flash ok" role="status" style={{ margin: 0 }}>From {d.factsDraft.deckName || 'your deck'}: check every figure below, fix anything that’s wrong, then publish. Nothing shows to investors until you do.
        <form action={discardDraft} style={{ display: 'inline', marginLeft: 8 }}><Back to={back} /><Hidden name="dealId" value={d.id} /><button className="btn xs o">Discard</button></form></div>}
      <form action={saveFacts} className="form"><Back to={back} /><Hidden name="dealId" value={d.id} />
        <label className="f full">The deal in a sentence or two<textarea name="summary" rows={2} maxLength={420} defaultValue={v.summary} placeholder="What you do and for whom, in plain English." /><span className="note" style={{ fontWeight: 400 }}>{(d.factsDraft ?? d.facts)?.brief?.ai ? 'Written from your deck with AI. Edit it so it sounds like you and says nothing the deck doesn’t.' : 'Shown first on your investor page. No hype: investors trust plain facts.'}</span></label>
        <label className="f">The problem<textarea name="problem" rows={2} maxLength={280} defaultValue={v.problem} /></label>
        <label className="f">What you do about it<textarea name="solution" rows={2} maxLength={280} defaultValue={v.solution} /></label>
        <label className="f">Why now<textarea name="whyNow" rows={2} maxLength={280} defaultValue={v.whyNow} /></label>
        <label className="f">How you make money<textarea name="model" rows={2} maxLength={280} defaultValue={v.model} /></label>
        {ta('metrics', 'Key numbers', 'One per line: label | value | note (optional). e.g. Paying customers | 41 | Nov 2026. Up to 6.', 4)}
        <label className="f">Revenue chart shows<select name="revenueKind" defaultValue={v.revenueKind}>{REVENUE_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label className="check" style={{ alignSelf: 'end' }}><input type="checkbox" name="useAccounts" defaultChecked={v.useAccounts} disabled={!months} /><span>{months ? `Also show monthly revenue and costs from my Financials (${months} month${months === 1 ? '' : 's'}) to investors who sign the NDA` : 'Connect Xero or QuickBooks, or add months in Financials, to show figures from your books'}</span></label>
        {ta('revenue', 'Revenue by period', 'period | amount, oldest first. e.g. 2025 | £180k. Mark forecasts with F, e.g. 2027F | £1.2m.', 4)}
        {ta('funds', 'Use of funds', 'label | percent, adding up to 100. e.g. Hiring | 45%', 4)}
        <label className="f">Total market<input name="tam" defaultValue={v.tam} placeholder="£2bn" /></label>
        <label className="f">Market you can serve<input name="sam" defaultValue={v.sam} placeholder="£300m" /></label>
        <label className="f">Share you aim for<input name="som" defaultValue={v.som} placeholder="£20m" /></label>
        <label className="f">Market, in a few words<input name="marketNote" defaultValue={v.marketNote} maxLength={120} placeholder="UK industrial heat" /></label>
        {ta('milestones', 'Milestones', 'when | what | done (leave off for planned). e.g. Q1 2026 | First paid pilot | done', 5)}
        {ta('team', 'Team', 'name | role | background. e.g. Leah Morgan | CEO | Ex-Rolls-Royce engineer', 4)}
        <label className="check full"><input type="checkbox" name="accurate" required /><span>These figures are accurate, match our deck and accounts, and forecasts are marked as forecasts.</span></label>
        <button className="btn full" style={{ justifySelf: 'start' }}>Publish to my investor page</button>
      </form>
      {me.role === 'irm' && d.facts && !d.facts.checkedAt && <form action={checkFacts} className="row"><Back to={back} /><Hidden name="dealId" value={d.id} /><button className="btn sm o">I’ve checked these against the deck and accounts</button></form>}
    </Card>
  );
}
