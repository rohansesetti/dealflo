// Every part of the platform on one screen, grouped by what someone came to do.
const GROUPS: { id: string; title: string; who: string; items: [string, string][] }[] = [
  {
    id: 'raise', title: 'Raise', who: 'For founders',
    items: [
      ['Investor Ready™ score', 'Eight areas, five points each, and a list of what to fix first.'],
      ['Analyst-signed memo', 'Your company written up the way investors read.'],
      ['Deal room', 'One-click NDA, data room and Q&A, with every view logged.'],
      ['Investor funnel', 'See who viewed, signed, opened the room and committed.'],
      ['Company tools', 'Cap table before and after the round, treasury, runway and financials.'],
      ['Investor updates', 'Send progress to everyone in your round in one go.'],
    ],
  },
  {
    id: 'invest', title: 'Invest', who: 'For investors',
    items: [
      ['Reviewed deals only', 'Nothing is listed without a score and a memo.'],
      ['Deal requests and alerts', 'Say what you want to back and hear when it goes live.'],
      ['One SPV per deal', 'Invest alongside others, with a minimum close before money moves.'],
      ['Portfolio and tax relief', 'Holdings valued at the latest round, SEIS and EIS tracked to the claim.'],
      ['Secondary market', 'Buy and sell shares in private companies between members.'],
      ['IP royalties', 'Back royalty streams from patents, brands and creative work.'],
    ],
  },
  {
    id: 'earn', title: 'Earn', who: 'For dealmakers and advisors',
    items: [
      ['Paid introductions', 'A tracked link, credit on every introduction and a share at close.'],
      ['Earnings and payouts', 'See what each introduction is worth and request payment in a click.'],
      ['Advisor services', 'List what you offer, take bookings and invoice founders.'],
      ['Rewards', 'Leaderboards and badges for the members who bring the most.'],
    ],
  },
  {
    id: 'learn', title: 'Learn', who: 'For students and new angels',
    items: [
      ['Courses and playbooks', 'From reading a cap table to closing your first round.'],
      ['Deal analyses', 'Write up live deals and get graded feedback from the team.'],
      ['Mentors', 'Book office hours with operators and investors.'],
      ['Community', 'Events, a members directory, videos, news and a library.'],
    ],
  },
];

export function FeatureMap() {
  return (
    <section id="everything" className="L-wrap M-sec" aria-labelledby="everything-h">
      <div className="M-head2"><h2 className="M-h2" id="everything-h">Everything in one place</h2><p className="M-lead">Whatever brought you here, the rest of the platform is one click away.</p></div>
      <div className="M-map">
        {GROUPS.map((g) => (
          <div key={g.id} className="M-mapc" id={`do-${g.id}`}>
            <header><h3>{g.title}</h3><span>{g.who}</span></header>
            <ul>{g.items.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          </div>
        ))}
      </div>
      <p className="M-mapnote">Secondary trades and royalty investments carry their own risks. Shares in private companies can be hard to sell, and you may not get back what you put in.</p>
    </section>
  );
}
