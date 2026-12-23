import type { Metadata } from 'next';
import { RolePage } from '@/components/RolePage';

export const metadata: Metadata = { title: 'Dealflo for advisors', description: 'Lawyers, accountants, CFOs and operators working with founders who are preparing to raise.' };

export default function Advisors() {
  return (
    <RolePage
      title="Work with founders who are getting ready to raise."
      lede="Lawyers, accountants, fractional CFOs and operators list their services on Dealflo and help founders fix what stands between them and a round."
      signup="/signup"
      gets={[
        ['A services listing', 'Say what you do, who for and how you charge, in one place founders already use.'],
        ['Bookable office hours', 'Open slots and let founders book a first conversation.'],
        ['Clients and invoices', 'Track the founders you work with and invoice them through the platform.'],
        ['Founders with a clear brief', 'Every company gets an Investor Ready™ fix list, so founders arrive knowing what they need.'],
        ['Events and community', 'Meet investors, founders and other advisors at Dealflo events.'],
        ['Invite and earn', 'Share your referral link and get credit for every member who joins through you.'],
      ]}
      steps={[
        ['Create your account', 'Choose “I’m an advisor” when you sign up.'],
        ['List your services', 'Add what you offer and your office hours.'],
        ['Founders book you', 'Straight from your listing or from their fix list.'],
        ['Do the work', 'Then keep clients and invoices together in Dealflo.'],
      ]}
      faq={[
        ['Who can list as an advisor?', 'Professionals who help founders prepare a raise: legal, tax and accounting, finance, and operations.'],
        ['Does Dealflo check advice?', 'No. You are responsible for your own services and any regulation that applies to them.'],
        ['Can I also invest?', 'Yes, if you qualify as an investor. That is a separate account step.'],
      ]}
    />
  );
}
