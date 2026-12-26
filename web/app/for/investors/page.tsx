import type { Metadata } from 'next';
import { DealView } from '@/components/HomeShots';
import { AudiencePage } from '@/components/Site';

export const metadata: Metadata = { title: 'Invest in private companies · Dealflo', description: 'Startups, growth companies, property and sport, each reviewed before it’s listed. See the numbers, the risks and the documents in one place.', alternates: { canonical: '/for/investors' } };

const TaxLine = <a className="H-taxline" href="/seis"><span className="H-w"><b>Some deals come with SEIS or EIS tax relief.</b><span>See what you could get back <i aria-hidden="true">→</i></span></span></a>;

export default function Investors() {
  return (
    <AudiencePage
      page="investors" role="investor"
      title="See the whole deal before you decide."
      lede="Startups, growth companies, property and sport. We review each deal first, then show you the numbers, the risks and the documents side by side."
      shot={<DealView />} caption="A sample company. Not a real deal."
      steps={[
        ['Create your account', 'Tell us what kind of investor you are. We check your identity and that you understand the risks.'],
        ['Take a day', 'UK rules give new investors 24 hours to think before they see any investments.'],
        ['Read the deals', 'Each has our review memo. Sign the NDA to open the deal room.'],
        ['Commit, or don’t', 'You choose how much. No money moves until the round reaches its minimum.'],
      ]}
      toolsTitle="Everything after the first deal, too."
      tools={[
        ['Deal requests', 'Say what you’re looking for, and get an alert when a match is listed.'],
        ['Syndicates', 'Invest alongside a lead whose judgement you trust.'],
        ['Portfolio', 'Your holdings, updates and documents in one place.'],
        ['SEIS and EIS tracker', 'See each certificate’s progress, and what you can still claim.'],
        ['Tax pack', 'One document to send your accountant at the end of the year.'],
        ['Secondary market', 'Offer shares to other members. There may not be a buyer.'],
      ]}
      extra={TaxLine}
      readingTitle="Know what you’re getting into."
      faq={[
        ['Who can invest?', 'People who pass our checks on identity and investor status: high net worth, sophisticated or restricted investors. You choose the one that fits when you join.'],
        ['How do you review a deal?', 'We score it across eight areas, from the team and market to the legals and round terms. Only deals that pass are listed, each with a memo signed off by a named analyst.'],
        ['Is the memo a recommendation?', 'No. It’s information to help you decide. We don’t give personal advice, so speak to an adviser if you’re unsure.'],
        ['What if a round doesn’t fill?', 'If it doesn’t reach its minimum, it usually doesn’t complete and the money you committed isn’t taken.'],
        ['What does it cost?', 'It depends on the deal. Every fee is set out in the documents before you commit.'],
        ['Could I lose money?', 'Yes, all of it. Most returns, if there are any, take years. Only invest what you can afford to lose.'],
      ]}
      end={{ title: 'Look before you invest.', text: 'Creating an account doesn’t commit you to anything. Your first step is to tell us who you are.' }}
    />
  );
}
