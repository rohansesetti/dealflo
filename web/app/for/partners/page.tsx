import type { Metadata } from 'next';
import { EarnView } from '@/components/DealPictures';
import { AudiencePage } from '@/components/Site';

export const metadata: Metadata = { title: 'Partner with Dealflo', description: 'For dealmakers, accountants, financial planners, R&D firms and lawyers. Introduce founders and investors, and follow each one in your own workspace.', alternates: { canonical: '/for/partners' } };

const Kinds = (
  <section className="H-sec mist" aria-labelledby="kinds-h">
    <div className="H-w">
      <h2 className="H-d2" id="kinds-h">Pick the account that fits you.</h2>
      <ul className="H-doors">
        <li><h3>Partner firm</h3><p>Accountants, planners, wealth managers, R&amp;D firms and law firms with clients of their own.</p><a className="H-pill" href="/signup?role=partner">Join as a firm</a></li>
        <li><h3>Dealmaker</h3><p>You know founders or investors, and want to introduce them and follow what happens.</p><a className="H-pill" href="/signup?role=dealmaker">Join as a dealmaker</a></li>
        <li><h3>Adviser</h3><p>You sell your own services to founders who are getting ready to raise.</p><a className="H-pill" href="/for/advisors">See the adviser page</a></li>
      </ul>
    </div>
  </section>
);

export default function Partners() {
  return (
    <AudiencePage
      page="partners" role="dealmaker"
      title="Introduce a deal. See it through."
      lede="For accountants, planners, R&D firms, lawyers and dealmakers. You bring the relationship. We do the review, the paperwork and the vehicle investors join through."
      beside shot={<EarnView />} caption="An illustration. What a partner earns depends on their agreement and the deals that close."
      signupLabel="Create a partner account"
      steps={[
        ['Create your account', 'Choose your industry, and your workspace is set up for it.'],
        ['Share your page', 'Clients who join from it are linked to your firm.'],
        ['Follow each one', 'See where every introduction has got to, from review to close.'],
        ['Get paid', 'What you’re owed under your agreement is recorded in your portal.'],
      ]}
      toolsTitle="Built around the clients you already have."
      tools={[
        ['Relief planner', 'For accountants and planners. Work out what SEIS or EIS could do for a client’s tax bill.'],
        ['Gains finder', 'For accountants and planners. Spot clients with a gain they may be able to put off or reduce.'],
        ['R&D cases', 'For R&D and grants firms. Keep each client’s claim in one place.'],
        ['Your own page', 'A Dealflo page in your firm’s name to send clients to.'],
        ['Clients choose what you see', 'Each one decides whether to share their investments and certificates.'],
        ['Playbook', 'For dealmakers. Short lessons on finding and introducing good deals.'],
      ]}
      extra={Kinds}
      readingTitle="Guides to share with clients."
      faq={[
        ['Who can be a partner?', 'Accountants, financial planners, wealth managers, R&D and grants firms, law firms, and individual dealmakers.'],
        ['How am I paid?', 'It depends on what you do and is set out in your agreement. We go through it on a call before you start.'],
        ['Do I need to be regulated?', 'It depends on what you do. Introducing or advising on investments can be a regulated activity, so check your own position before you start.'],
        ['Do you contact my clients?', 'Clients who join have their own account, so we contact them about it. You can see how each introduction is going.'],
        ['Can I also invest or raise?', 'Yes, with the right type of account. Tell us on the call and we’ll set it up.'],
      ]}
      end={{ title: 'Bring us your next introduction.', text: 'Set up your workspace now, or talk through your clients with us first.' }}
    />
  );
}
