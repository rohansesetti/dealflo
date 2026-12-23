import type { Metadata } from 'next';
import { LegalPage, company } from '@/components/Legal';

export const metadata: Metadata = { title: 'Complaints · Dealflo' };

export default function Complaints() {
  const c = company();
  return (
    <LegalPage title="Complaints" updated="23 December 2026">
      <p>If you’re unhappy with Dealflo, we want to know so we can put it right.</p>
      <h2>How to complain</h2>
      <p>Email <a href={`mailto:${c.email}`}>{c.email}</a> with “Complaint” in the subject, or write to us at {c.address}. If you have an account, you can also raise it from Ask the team. Tell us what happened, when, and what you’d like us to do.</p>
      <h2>What happens next</h2>
      <ul>
        <li>We’ll confirm we’ve received your complaint within 5 business days and tell you who is handling it.</li>
        <li>We aim to resolve it as quickly as we can. You’ll get our final response in writing within 8 weeks.</li>
        <li>If we can’t finish within 8 weeks, we’ll write to explain why and when we expect to.</li>
      </ul>
      <h2>If you’re not satisfied</h2>
      <p>If you’re eligible, you may be able to refer your complaint to the Financial Ombudsman Service, free of charge, within 6 months of our final response, or if 8 weeks have passed without one: <a href="https://www.financial-ombudsman.org.uk" rel="noopener noreferrer">financial-ombudsman.org.uk</a>, 0800 023 4567. The Ombudsman does not cover poor investment performance.</p>
      <p>Complaints about how we handle your personal data can also go to the Information Commissioner’s Office.</p>
    </LegalPage>
  );
}
