import type { ReactNode } from 'react';
import { PublicFooter, PublicHeader } from './PublicFrame';

// Company details for the legal pages come from server settings, so they're set once.
// Anything not set shows as a highlighted [gap] so it can't go live unnoticed.
export function company() {
  const e = process.env;
  const v = (x: string | undefined, gap: string): ReactNode => (x ? x : <span className="H-fill">{`[${gap}]`}</span>);
  return {
    name: v(e.LEGAL_NAME, 'company legal name'), number: v(e.COMPANY_NUMBER, 'company number'), address: v(e.REGISTERED_ADDRESS, 'registered office address'),
    ico: v(e.ICO_NUMBER, 'ICO registration number'), email: e.CONTACT_EMAIL || 'hello@dealflo.uk', privacyEmail: e.PRIVACY_EMAIL || e.CONTACT_EMAIL || 'privacy@dealflo.uk',
    fca: v(e.FCA_STATUS, 'FCA status, e.g. "an appointed representative of X Ltd (FRN 000000), which is authorised and regulated by the Financial Conduct Authority"'),
    complete: !!(e.LEGAL_NAME && e.COMPANY_NUMBER && e.REGISTERED_ADDRESS && e.ICO_NUMBER && e.FCA_STATUS),
  };
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const c = company();
  return (
    <div className="H">
      <PublicHeader />
      <main className="H-w" style={{ padding: '64px max(4vw,20px) 96px', maxWidth: 820 }}>
        <h1 className="H-d3">{title}</h1>
        <p className="H-small" style={{ margin: '14px 0 24px' }}>Last updated {updated}</p>
        {(!c.complete || process.env.LEGAL_REVIEWED !== 'yes') && <p className="H-draft" role="note">Draft for legal review. Highlighted gaps are filled from the site settings. Set LEGAL_REVIEWED=yes once your lawyer has approved this page.</p>}
        <div className="prose" style={{ lineHeight: 1.65 }}>{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}
