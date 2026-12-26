import type { Metadata } from 'next';
import { RaiseView } from '@/components/HomeShots';
import { AudiencePage } from '@/components/Site';

export const metadata: Metadata = { title: 'Raise investment for your company · Dealflo', description: 'Send your deck and get a page investors can read, a score that shows what to fix, and one line on your cap table.', alternates: { canonical: '/for/founders' } };

export default function Founders() {
  return (
    <AudiencePage
      page="founders" role="founder"
      title="Send a deck. Get a page investors read."
      lede="We pull out the numbers, write the brief and check it with you. Investors join through one vehicle, so your cap table gains one line."
      beside shot={<RaiseView />} caption="An illustration of what we read from a deck."
      steps={[
        ['Create your account', 'Add your company and upload your deck. We fill in what we can find.'],
        ['Get your score', 'We look at eight areas and give you a list of what to fix, in order.'],
        ['Go live', 'Once you pass review, investors can read your page and ask to see the deal room.'],
        ['Close', 'When you reach your minimum, we handle the paperwork with you.'],
      ]}
      toolsTitle="What you can do from day one."
      tools={[
        ['Investor Ready™ score', 'See where you’re strong, and what investors will question.'],
        ['Raise calculator', 'Work out how much to raise and how much of the company it costs.'],
        ['Cap table', 'See who owns what now, and after the round.'],
        ['Cash and runway', 'Track what you spend and how many months you have left.'],
        ['Deal room', 'Share documents behind an NDA, and see who has opened them.'],
        ['Find an advisor', 'Lawyers, accountants and part-time CFOs who work with founders.'],
      ]}
      readingTitle="Raising, explained."
      faq={[
        ['What kind of companies do you list?', 'Startups, growth companies, property and sport. We look at every application, and tell you if you’re not ready yet.'],
        ['Do I need a finished deck?', 'It helps, but you can start without one. Your fix list tells you what’s missing.'],
        ['Do I need SEIS or EIS?', 'No. It can make a round easier to fill, and we’ll ask whether you have advance assurance from HMRC.'],
        ['Will everyone see my numbers?', 'No. Your deal room only opens to investors who’ve signed the NDA.'],
        ['What does it cost?', 'We go through it with you, and set out every fee in writing before you agree to anything.'],
        ['Do you guarantee I’ll raise?', 'No. Investors make their own decisions. We help you get in front of them with your numbers in order.'],
      ]}
      end={{ title: 'Find out what to fix first.', text: 'Create an account, add your deck and see what investors would ask about.' }}
    />
  );
}
