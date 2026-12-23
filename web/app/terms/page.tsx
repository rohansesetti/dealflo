import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, company } from '@/components/Legal';

export const metadata: Metadata = { title: 'Terms of use · Dealflo' };

export default function Terms() {
  const c = company();
  return (
    <LegalPage title="Terms of use" updated="23 December 2026">
      <p>These terms apply when you use dealflo.uk. Dealflo is run by {c.name} (company number {c.number}), {c.address}. {c.name} is {c.fca}.</p>

      <h2>Who can invest</h2>
      <p>Investments on Dealflo are high risk and are only shown to people who have declared themselves certified high net worth, self-certified sophisticated or restricted investors, passed our appropriateness assessment, verified their identity and waited the 24-hour cooling-off period the rules require for first-time investors. You must tell us if anything you declared changes.</p>

      <h2>No advice</h2>
      <p>Dealflo does not give investment, tax or legal advice. Information about companies, tax relief and our calculators is general and may not suit your circumstances. Speak to a qualified adviser before you invest. Read the <Link href="/risk">risk summary</Link> before investing.</p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate information and keep your password and two-step codes private. You’re responsible for what happens on your account.</li>
        <li>One account per person. Partner firms may only invite clients with their permission.</li>
        <li>We may suspend an account that breaks these terms, puts others at risk, or where the law requires us to.</li>
      </ul>

      <h2>Confidential information</h2>
      <p>Deal rooms hold confidential information shared under the non-disclosure terms you accept when you enter them. Don’t share it outside Dealflo except with your own professional advisers.</p>

      <h2>Founders and companies</h2>
      <p>Founders must make sure what they publish is accurate, not misleading and kept up to date, and that they have the right to share it. We review companies before listing them but this is not a guarantee of their quality or prospects.</p>

      <h2>Fees</h2>
      <p>Any fee is shown to you before you agree to it. Investment terms, including any fees and carry, are set out in each investment’s documents, which take precedence over this page.</p>

      <h2>Our liability</h2>
      <p>We don’t exclude liability where the law doesn’t allow it, including for fraud, or for death or personal injury caused by negligence. Otherwise, we are not liable for losses from investments you choose to make, or for indirect losses.</p>

      <h2>Changes and law</h2>
      <p>We’ll tell you about important changes to these terms before they apply. These terms are governed by the law of England and Wales. Questions: <a href={`mailto:${c.email}`}>{c.email}</a>. Complaints: see our <Link href="/complaints">complaints procedure</Link>.</p>
    </LegalPage>
  );
}
