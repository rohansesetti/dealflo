import type { Metadata } from 'next';
import { LegalPage } from '@/components/Legal';

export const metadata: Metadata = { title: 'Cookies · Dealflo' };

export default function Cookies() {
  const rows: [string, string, string][] = [
    ['dealflo_session', 'Keeps you signed in.', '30 days, or until you log out'],
    ['dealflo_login', 'Remembers the first login step while you enter your two-step code.', '10 minutes'],
    ['ledger_state', 'Protects the connection to Xero or QuickBooks while you approve it.', '10 minutes'],
  ];
  return (
    <LegalPage title="Cookies" updated="23 December 2026">
      <p>Dealflo only uses cookies that are strictly necessary to run the site, so we don’t ask for consent and don’t show a cookie banner. We don’t use advertising or tracking cookies. We count page visits without cookies and without identifying you.</p>
      <div className="scroll"><table className="H-table"><thead><tr><th>Cookie</th><th>What it does</th><th>How long</th></tr></thead>
        <tbody>{rows.map(([n, w, h]) => <tr key={n}><td><code>{n}</code></td><td>{w}</td><td>{h}</td></tr>)}</tbody></table></div>
      <p>Pitch videos from YouTube (privacy-enhanced mode), Vimeo or Loom, and pitch decks from Google or Canva, may set their own cookies when you open them. If we ever add cookies that aren’t strictly necessary, we’ll ask you first.</p>
    </LegalPage>
  );
}
