import type { Metadata } from 'next';
import { LegalPage, company } from '@/components/Legal';

export const metadata: Metadata = { title: 'Privacy policy · Dealflo' };

export default function Privacy() {
  const c = company();
  return (
    <LegalPage title="Privacy policy" updated="23 December 2026">
      <p>This policy explains what personal information Dealflo collects, why, who we share it with and your rights. Dealflo is run by {c.name} (company number {c.number}), {c.address}. We are the controller of your personal data and are registered with the Information Commissioner’s Office under number {c.ico}. Contact us about privacy at <a href={`mailto:${c.privacyEmail}`}>{c.privacyEmail}</a>.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your name, email, organisation, role and password (stored only as a one-way scrambled hash).</li>
        <li><b>Investor checks:</b> the investor status you declare, your answers to the appropriateness quiz, and the result of your identity check. If we use Stripe Identity, Stripe handles your ID document and selfie and tells us the result; we don’t keep copies of the document.</li>
        <li><b>Investment activity:</b> deals you view, NDAs you sign, amounts you soft-circle or commit, syndicates you join, and your SEIS and EIS records.</li>
        <li><b>Company information</b> founders share to raise, including documents in deal rooms, and financial figures if you connect Xero or QuickBooks.</li>
        <li><b>Messages and requests</b> you send to other members or to our team.</li>
        <li><b>Security and usage:</b> when you sign in, whether you use two-step login, and a record of important account changes. We count page visits without cookies and without identifying you: we store the page and the website that sent the visit, not your IP address.</li>
      </ul>

      <h2>Why we use it, and our lawful basis</h2>
      <ul>
        <li>To run your account and the services you ask for: <b>contract</b>.</li>
        <li>To check who you are, whether investments are appropriate for you, and to prevent fraud and money laundering: <b>legal obligation</b>, and our <b>legitimate interest</b> in keeping the platform safe.</li>
        <li>To keep the records financial services rules require: <b>legal obligation</b>.</li>
        <li>To send service emails such as sign-in links, request replies and reminders to finish setting up: <b>contract</b> and <b>legitimate interest</b>.</li>
        <li>To send news and marketing: only with your <b>consent</b>, which you can withdraw at any time.</li>
      </ul>

      <h2>Who we share it with</h2>
      <ul>
        <li>Companies whose deal rooms you enter, and their advisers, to the extent needed for you to invest (for example your name and the amount you commit).</li>
        <li>A partner firm (such as your accountant) only if you joined through them and chose to share. You can turn this off on your profile at any time.</li>
        <li>Service providers who work for us: hosting, our database provider, email delivery (Resend), identity checks (Stripe), and accounting software you connect. They may only use your data to provide their service to us.</li>
        <li>Regulators, law enforcement and professional advisers where the law requires or allows it.</li>
      </ul>
      <p>Some providers process data outside the UK. When they do, we rely on UK adequacy regulations or the UK International Data Transfer Agreement or Addendum.</p>

      <h2>How long we keep it</h2>
      <p>We keep account and investment records for as long as you have an account and then for the period the law requires, which for identity and anti-money-laundering records is generally five years after our relationship ends. Page-visit counts hold no personal data. You can ask us to close your account at any time.</p>

      <h2>Your rights</h2>
      <p>You can ask to see the personal data we hold about you, correct it, delete it, restrict or object to how we use it, or receive a copy to move elsewhere. Some rights are limited where we must keep records by law. Email <a href={`mailto:${c.privacyEmail}`}>{c.privacyEmail}</a>; we reply within one month.</p>
      <p>If you’re unhappy with how we handle your data, please tell us first. You can also complain to the Information Commissioner’s Office at <a href="https://ico.org.uk/make-a-complaint/" rel="noopener noreferrer">ico.org.uk</a>.</p>

      <h2>Security</h2>
      <p>Passwords are hashed, connections are encrypted, tokens from connected services are encrypted at rest, and team accounts must use two-step login. You can turn on two-step login for your own account too.</p>
    </LegalPage>
  );
}
