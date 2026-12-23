import type { Metadata } from 'next';
import { RolePage } from '@/components/RolePage';

export const metadata: Metadata = { title: 'Dealflo for students', description: 'Learn how early-stage deals are found, judged and closed, using real rounds on Dealflo.' };

export default function Students() {
  return (
    <RolePage
      title="Learn venture by working on real deals."
      lede="The student track shows you how early-stage deals are found, judged and closed, using the same rounds our investors look at."
      signup="/signup"
      gets={[
        ['Courses and playbooks', 'Short lessons on reading a pitch, a cap table and a round, SEIS and EIS, and how a deal closes.'],
        ['Deal analyses', 'Write up live deals in a set format. The team grades each one and tells you what to sharpen.'],
        ['Mentors', 'Book office hours with operators and investors who use the platform.'],
        ['A certificate', 'Finish the course and your analyses to earn a certificate you can share.'],
        ['Events and community', 'Pitch evenings, the members directory, videos, news and the library.'],
        ['Case studies and leaderboards', 'Learn from past deals, and see how your analyses rank against other students.'],
      ]}
      steps={[
        ['Create your account', 'Choose “I’m learning” when you sign up.'],
        ['Work through the courses', 'At your own pace, in order or by topic.'],
        ['Analyse live deals', 'Submit write-ups and get graded feedback.'],
        ['Earn your certificate', 'Then keep going: mentors, events and harder deals.'],
      ]}
      faq={[
        ['Who is the student track for?', 'Students and career changers who want to work in venture capital, private equity or startups.'],
        ['Do I need a finance background?', 'No. The courses start from the basics and build up.'],
        ['Can I invest as a student?', 'Only if you separately qualify as an investor. Learning on Dealflo does not give you access to invest.'],
      ]}
    />
  );
}
