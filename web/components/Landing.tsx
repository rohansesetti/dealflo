import { BookButton } from './BookButton';
import type { Role } from '@/lib/validation';

// Illustrative content only. Everything shown about a deal here is an example, and is labelled as one:
// real deal figures on a public page are a financial promotion and need sign-off before they go live.
const EXAMPLE = { company: 'Example Co.', tagline: 'Payments tools for independent creators', sector: 'Media', relief: 'SEIS', round: '£150k', cap: '£2M', score: 31, raisedPct: 64 };
const AREAS = ['Team', 'Market', 'Product', 'Traction', 'Financials', 'Legal', 'Round terms', 'Data room'];
const PER = AREAS.map((_, i) => Math.floor(EXAMPLE.score / 8) + (i < EXAMPLE.score % 8 ? 1 : 0));

const FEED: [string, string, string][] = [
  ['◆', 'A fintech company earned Investor Ready™', '#C9A227'],
  ['+', 'A climate company opened a seed round', '#0A1628'],
  ['Q', 'A founder answered an investor question', '#7A5B00'],
  ['✓', 'An angel signed the NDA for a health round', '#5A6372'],
  ['◆', 'A B2B software memo was signed off', '#C9A227'],
  ['+', 'A media company opened a pre-seed round', '#0A1628'],
];

const FEATURES = ['Analyst-signed memos', 'One-click NDA', 'Founder Q&A', 'Data room per deal', 'SEIS / EIS flagged', 'One SPV per deal', 'Minimum close protection', 'Tracked introductions'];

type Step = [string, string, string, string];
const STEPS: Record<Role, Step[]> = {
  founder: [
    ['Send your material', 'Deck, model and a short note on the round.', 'We read it before we meet.', 'Day 1'],
    ['Intro call', '20 minutes on Google Meet.', "We say plainly if it's a fit and what's missing.", 'Within a week'],
    ['Get investor-ready', 'Fix what we flag and approve your memo.', 'Score you across eight areas, write the memo, get analyst sign-off.', '1–2 weeks'],
    ['Raise', 'Answer investor questions and run one live Q&A.', 'Run the deal room and close the round in one SPV.', 'Until close'],
  ],
  investor: [
    ['Send your profile', 'Cheque size, sectors and what you look for.', 'Check and approve your account.', 'Day 1'],
    ['Intro call', '20 minutes on Google Meet.', 'Walk you through how deals are reviewed.', 'Within a week'],
    ['Diligence', 'Sign a one-click NDA, read the memo, ask the founder.', 'Open the memo, data room and live Q&A.', 'At your pace'],
    ['Invest', 'Soft-circle or commit, then fund your place.', 'Hold funds until the minimum close and handle the SPV.', "When you're ready"],
  ],
  dealmaker: [
    ['Send your network', 'Who you know and deals you could bring now.', 'Review your fit and agree terms on the call.', 'Day 1'],
    ['Intro call', '20 minutes on Google Meet.', 'Set you up with a tracked referral link.', 'Within a week'],
    ['Introduce', 'Send us founders raising or investors looking.', 'Run the review, memo, investor process and close.', 'Any time'],
    ['Get paid', 'Nothing to do.', 'Pay your share when the round you brought closes.', 'At close'],
  ],
};

const AUDIENCES: { role: Role; label: string; title: string; body: string; ticks: string[] }[] = [
  { role: 'founder', label: 'Founders', title: 'Raise from investors who have already read your memo.', body: 'You bring the company. We make it investor-ready, write it up the way investors want to read it, and run the round with you.', ticks: ['A score out of 40 and a clear fix list', 'An analyst-signed investment memo', 'One SPV for the whole round'] },
  { role: 'investor', label: 'Investors', title: 'Only see deals that have been checked first.', body: 'Every company on Dealflo has passed our review. You get the memo, the data room and the founder, then decide.', ticks: ['Reviewed companies only', 'Every figure in the memo sourced', 'SEIS / EIS flagged up front'] },
  { role: 'dealmaker', label: 'Dealmakers', title: 'Turn your network into deals.', body: 'You make the introduction. We do the review, the memo, the investor process and the paperwork, and keep you updated at every step.', ticks: ['Credit on every introduction', 'A dashboard for each deal you bring', 'Paid when the round closes'] },
];

const RoleLinks = () => (
  <span className="L-links" style={{ justifyContent: 'center' }}>
    <BookButton role="founder" plain>I&apos;m raising</BookButton>
    <span className="L-dot" />
    <BookButton role="investor" plain>I&apos;m investing</BookButton>
    <span className="L-dot" />
    <BookButton role="dealmaker" plain>I make introductions</BookButton>
  </span>
);

const Brand = ({ small }: { small?: boolean }) => (
  <span className="L-brand">
    <span className="L-dia" style={{ background: '#C9A227', ...(small ? { width: 9, height: 9 } : {}) }} />
    <span className="L-h" style={{ fontSize: small ? 18 : 20, fontWeight: 700, color: small ? '#F2F0EA' : undefined }}>Dealflo</span>
  </span>
);

export function Landing() {
  return (
    <div className="L-root">
      <section className="L-hero2">
        <div className="L-bg" aria-hidden="true"><span className="L-grid" /><span className="L-glow L-g1" /><span className="L-glow L-g2" /></div>
        <header className="L-top" style={{ position: 'relative' }}>
          <Brand />
          <nav aria-label="Homepage" className="L-nav">
            <a href="#product">Product</a><a href="#who">Who it&apos;s for</a><a href="#how">How it works</a><a href="#book">Book a call</a>
          </nav>
          <span style={{ display: 'flex', gap: 8 }}><BookButton className="L-btn L-sm L-light">Book a call</BookButton></span>
        </header>
        <div className="L-wrap L-hc">
          <a className="L-pill L-in1" href="#product"><span className="L-pill-new">New</span><span>Every deal comes with an analyst-signed memo</span><span aria-hidden="true">→</span></a>
          <h1 className="L-h L-big2 L-in2">
            <span className="L-grad">Where private deals<br />get </span>
            <span className="L-rot" aria-hidden="true"><i>done.</i><i>funded.</i><i>closed.</i></span>
            <span className="sr">done.</span>
          </h1>
          <p className="L-sub L-in3">The investment platform for UK startups. Founders get reviewed and written up as a memo. Investors only see deals that pass. Dealmakers get paid when rounds close.</p>
          <div className="L-ctas L-in4">
            <BookButton className="L-btn L-gold L-shine">Book an intro call →</BookButton>
            <a className="L-btn L-outline" href="#how">See how it works</a>
          </div>
          <div className="L-in4"><RoleLinks /></div>
          <div className="L-trust L-in4"><span><b>Analyst-reviewed</b> deals only</span><span><b>SEIS / EIS</b> flagged</span><span><b>1 SPV</b> per deal</span><span><b>UK</b> startups</span></div>
        </div>

        <div className="L-wrap L-stagew L-in5">
          <div className="L-stage">
            <div className="L-winbar2"><span aria-hidden="true"><i /><i /><i /></span><span>dealflo.uk · illustrative example</span></div>
            <div className="L-sgrid">
              <div className="L-dealcard">
                <div className="L-dc-top"><span className="L-logo">EC</span><span><b>{EXAMPLE.company}</b><br /><small>{EXAMPLE.tagline}</small></span></div>
                <div className="L-chips"><span className="L-chip L-chip-g">◆ Investor Ready™</span><span className="L-chip">{EXAMPLE.relief}</span><span className="L-chip">{EXAMPLE.sector}</span></div>
                <div className="L-terms"><span><small>Round</small><b>{EXAMPLE.round}</b></span><span><small>Cap</small><b>{EXAMPLE.cap}</b></span><span><small>Score</small><b>{EXAMPLE.score}/40</b></span></div>
                <div className="L-prog">
                  <span className="L-prog-bar"><i style={{ ['--to' as string]: `${EXAMPLE.raisedPct}%` }} /></span>
                  <span className="L-prog-l"><span>Example round</span><span>{EXAMPLE.raisedPct}% committed</span></span>
                </div>
                <span className="L-fakebtn">Commit to the round</span>
              </div>
              <div className="L-feedw">
                <span className="L-feedh">How deals move</span>
                <div className="L-feed"><ul>{[...FEED, ...FEED].map(([icon, text, bg], i) => <li key={i}><span className="L-fi" style={{ background: bg }}>{icon}</span><span>{text}</span></li>)}</ul></div>
              </div>
            </div>
            <span className="L-float L-f1">✓ NDA signed in one click</span>
            <span className="L-float L-f2">◆ Memo signed off by an analyst</span>
            <span className="L-float L-f3">◇ Minimum close reached</span>
          </div>
        </div>
        <div className="L-mq" aria-label="What's included"><div className="L-mq-t">{[...FEATURES, ...FEATURES, ...FEATURES].map((f, i) => <span className="L-mq-i" key={i}><b>{f}</b></span>)}</div></div>
      </section>

      <div className="L-dark">
        <section className="L-wrap L-state" aria-label="Why Dealflo">
          <h2 className="L-h"><span className="L-rv">Most private rounds stall in inboxes, spreadsheets and unread decks.</span> <span className="L-rv L-mut2">Dealflo runs the whole thing, from the first look to the final close, in one place.</span></h2>
        </section>

        <section id="product" className="L-wrap L-chap" aria-label="Review">
          <div className="L-ch-h L-rv"><span className="L-ch-n">1.0</span><span className="L-ch-k">Review</span><h3 className="L-h">Every company is checked<br /><span className="L-mut2">before an investor sees it.</span></h3></div>
          <div className="L-bento">
            <article className="L-tile L-w2 L-rv">
              <header><span className="L-tk">Scorecard · example</span><span className="L-tv">{EXAMPLE.score}<small>/40</small></span></header>
              <ul className="L-score">{AREAS.map((a, i) => <li key={a}><span>{a}</span><span className="L-sb"><i style={{ ['--w' as string]: `${((PER[i] ?? 0) / 5) * 100}%` }} /></span><b>{PER[i]}</b></li>)}</ul>
              <p className="L-tp">Eight areas, five points each. Founders get the fix list either way.</p>
            </article>
            <article className="L-tile L-rv">
              <header><span className="L-tk">Investment memo</span></header>
              <div className="L-paper"><span className="L-pt">{EXAMPLE.company} · Seed</span><span className="L-ln" style={{ width: '92%' }} /><span className="L-ln" style={{ width: '78%' }} /><span className="L-ln" style={{ width: '85%' }} /><span className="L-pt2">Risks</span><span className="L-ln" style={{ width: '70%' }} /><span className="L-ln" style={{ width: '58%' }} /><span className="L-sig"><em>Analyst</em><small>Sign-off</small></span></div>
              <p className="L-tp">Written the way investors read. Every figure sourced.</p>
            </article>
          </div>
        </section>

        <section className="L-wrap L-chap" aria-label="Diligence">
          <div className="L-ch-h L-rv"><span className="L-ch-n">2.0</span><span className="L-ch-k">Diligence</span><h3 className="L-h">One room per deal.<br /><span className="L-mut2">Nothing lost in email threads.</span></h3></div>
          <div className="L-bento L-b3">
            <article className="L-tile L-rv"><header><span className="L-tk">NDA</span></header><div className="L-nda"><span className="L-sw"><i /></span><span><b>Signed</b><small>One click, stored against the deal</small></span></div><ol className="L-log"><li>Opened the memo</li><li>Viewed the model</li><li>Asked a question</li></ol></article>
            <article className="L-tile L-rv"><header><span className="L-tk">Data room</span></header><ul className="L-files">{[['MEMO', 'Investment memo'], ['PDF', 'Pitch deck'], ['XLSX', 'Financial model'], ['PDF', 'Cap table'], ['VIDEO', 'Founder pitch']].map(([t, n]) => <li key={n}><span className={`L-ft L-ft-${t}`}>{t}</span>{n}</li>)}</ul></article>
            <article className="L-tile L-rv"><header><span className="L-tk">Founder Q&amp;A</span></header><div className="L-qa"><p className="L-q">What does churn look like after month three?</p><p className="L-a"><b>Founder</b>The cohort table is in the data room. Here&apos;s the short version.</p></div><p className="L-tp">Answers pinned for every investor in the room.</p></article>
          </div>
        </section>

        <section className="L-wrap L-chap" aria-label="Close">
          <div className="L-ch-h L-rv"><span className="L-ch-n">3.0</span><span className="L-ch-k">Close</span><h3 className="L-h">One SPV per deal.<br /><span className="L-mut2">Money moves only at the minimum close.</span></h3></div>
          <div className="L-bento">
            <article className="L-tile L-w2 L-rv">
              <header><span className="L-tk">Structure</span></header>
              <svg className="L-spv" viewBox="0 0 560 190" role="img" aria-label="Investors pool into one SPV, which invests in the company">
                {[30, 95, 160].map((y, i) => (
                  <g key={y}>
                    <circle cx="46" cy={y} r="20" fill="#13243F" stroke="#2A3D5E" />
                    <text x="46" y={y + 4} textAnchor="middle" fontSize="11" fill="#C8D0DC" fontWeight="600">{['A', 'B', 'C'][i]}</text>
                    <path className="L-flow" d={`M70 ${y} C 150 ${y}, 170 95, 236 95`} fill="none" stroke="#E3B341" strokeWidth="1.6" />
                  </g>
                ))}
                <rect x="236" y="68" width="112" height="54" rx="10" fill="#0E1C33" stroke="#E3B341" />
                <text x="292" y="92" textAnchor="middle" fontSize="13" fill="#F2F0EA" fontWeight="700">Dealflo SPV</text>
                <text x="292" y="109" textAnchor="middle" fontSize="10.5" fill="#8A94A6">one line on the cap table</text>
                <path className="L-flow" d="M348 95 L 430 95" fill="none" stroke="#E3B341" strokeWidth="1.6" />
                <rect x="430" y="70" width="110" height="50" rx="10" fill="#F2F0EA" />
                <text x="485" y="100" textAnchor="middle" fontSize="13" fill="#0A1628" fontWeight="700">The company</text>
              </svg>
              <p className="L-tp">Investors pool into one vehicle, so the founder&apos;s cap table stays clean.</p>
            </article>
            <article className="L-tile L-rv">
              <header><span className="L-tk">Minimum close</span></header>
              <div className="L-gauge">
                <svg viewBox="0 0 200 110" aria-hidden="true">
                  <path d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#1C2C47" strokeWidth="12" strokeLinecap="round" />
                  <path className="L-garc" d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#E3B341" strokeWidth="12" strokeLinecap="round" pathLength={100} />
                  <line x1="100" y1="6" x2="100" y2="26" stroke="#F2F0EA" strokeWidth="2" />
                </svg>
                <span><b>Reached</b><small>Funds release to the company</small></span>
              </div>
              <p className="L-tp">Below the minimum, nobody&apos;s money moves.</p>
            </article>
          </div>
        </section>

        <section id="who" className="L-wrap L-aud" aria-label="Who it's for">
          <h2 className="L-h L-h2 L-rv">Built for every side<br /><span className="L-mut2">of the deal.</span></h2>
          <div className="L-tabs">
            {AUDIENCES.map((a, i) => [
              <input key={`i-${a.role}`} type="radio" name="laud" id={`laud-${a.role}`} defaultChecked={i === 0} />,
              <label key={`l-${a.role}`} htmlFor={`laud-${a.role}`}>{a.label}</label>,
            ])}
            {AUDIENCES.map((a) => (
              <div key={a.role} className={`L-panel L-p-${a.role}`}>
                <div className="L-pl">
                  <h3 className="L-h">{a.title}</h3>
                  <p>{a.body}</p>
                  <ul className="L-ticks2">{a.ticks.map((t) => <li key={t}>{t}</li>)}</ul>
                  <BookButton role={a.role} className="L-btn L-gold">Book an intro call</BookButton>
                </div>
                <ol className="L-tl">{STEPS[a.role].map((s, i) => <li key={s[0]}><span className="L-tn">0{i + 1}</span><div><b>{s[0]}</b><span>{s[1]}</span><span className="L-us">{s[2]}</span></div><span className="L-tt">{s[3]}</span></li>)}</ol>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="L-wrap L-book" aria-label="How it works">
          <div id="book" />
          <h2 className="L-h L-rv">Start with a call<span style={{ color: '#E3B341' }}>.</span></h2>
          <p className="L-sub2 L-rv">Send us your material, then pick a time. We read everything before we meet, so the call is about your deal, not introductions.</p>
          <ol className="L-3">
            {[['Send your material', 'Deck, model and links for founders. Cheque size and focus for investors. Your network for dealmakers.'], ['Pick a time', '20 minutes, at a time that suits you. Times are UK time.'], ['Meet the team', 'On Google Meet. We tell you clearly what happens next.']].map(([t, d], i) => (
              <li key={t} className="L-rv"><span className="L-tn">0{i + 1}</span><b>{t}</b><span>{d}</span></li>
            ))}
          </ol>
          <div className="L-ctas" style={{ justifyContent: 'center' }}><BookButton className="L-btn L-gold L-shine">Book an intro call →</BookButton></div>
          <RoleLinks />
        </section>

        <footer className="L-foot">
          <div className="L-wrap">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><Brand small /><span style={{ fontSize: 13 }}>dealflo.uk</span></div>
            <p><strong style={{ color: '#F2F0EA' }}>Capital at risk.</strong> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are illiquid. Dealflo does not give investment advice.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
