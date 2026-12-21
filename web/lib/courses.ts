// Self-paced courses for students. Short, practical, UK-focused. Progress is stored on the member's account.
export interface Course { id: string; title: string; level: string; lessons: [string, string][] }

export const COURSES: Course[] = [
  { id: 'dealmaker', title: 'Dealmaker playbook', level: 'For dealmakers', lessons: [
    ['What a good introduction looks like', 'A founder who is raising now, has a deck and a model, and knows the round size. An investor who has written a cheque in the last year.'],
    ['Qualifying a founder in ten minutes', 'Revenue or real users, a clear use of the money, a reason it works now, and a founder who answers straight.'],
    ['Qualifying an investor', 'Cheque size, sectors, how they decide, and whether they need SEIS or EIS relief before 5 April.'],
    ['Making the introduction', 'Use your Dealflo introduction form or your referral link so it is credited to you from day one.'],
    ['Following through to close', 'Keep both sides warm, flag problems early to the team, and you are paid when the round completes.'],
  ] },
  { id: 'deck', title: 'Reading a pitch deck', level: 'Start here', lessons: [
    ['The problem and the customer', 'Who has the problem, how badly, and how they solve it today.'],
    ['Market size', 'Bottom-up beats top-down: customers you can reach × the price they will pay.'],
    ['Traction', 'Revenue, retention and growth rate, and which numbers are vanity.'],
    ['Team', 'Why these people, and why they win this market.'],
    ['The ask', 'How much, at what valuation, and what it buys.'],
  ] },
  { id: 'tax', title: 'SEIS and EIS basics', level: 'Start here', lessons: [
    ['What the schemes are', 'UK tax reliefs that reduce the risk of investing in early-stage companies.'],
    ['Relief rates', 'SEIS gives 50% and EIS 30% income tax relief, up to annual limits.'],
    ['Holding period', 'Hold the shares for 3 years, and the company must stay qualifying.'],
    ['Loss relief and capital gains', 'What happens if the company fails, or does well.'],
  ] },
  { id: 'val', title: 'Valuation for early-stage deals', level: 'Intermediate', lessons: [
    ['Pre-money and post-money', 'How the round size and valuation set the equity sold.'],
    ['Comparables', 'Using similar rounds to sense-check a price.'],
    ['Dilution', "What later rounds do to an early investor's stake."],
    ['SAFEs and ASAs', 'Convertible instruments, caps and discounts.'],
  ] },
  { id: 'memo', title: 'Writing an investment memo', level: 'Intermediate', lessons: [
    ['Thesis in one paragraph', 'Why this company, why now, and what a great outcome looks like.'],
    ['Risks and mitigants', 'Name the risks honestly, then what reduces them.'],
    ['The numbers', 'Unit economics and the path to the next round.'],
    ['Recommendation', 'Invest, pass or watch, and what would change your mind.'],
  ] },
];
