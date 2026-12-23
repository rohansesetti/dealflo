import type { ReactNode } from 'react';
import { BookButton } from './BookButton';
import { Calculators } from './Calculators';
import { FeatureMap } from './FeatureMap';
import type { Role } from '@/lib/validation';

// Homepage body, after the hero: feature cards, one row per audience, how it works, FAQ, closing section, footer.
// Visuals are product illustrations, not real data.

const ICONS: Record<string, ReactNode> = {
  score: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  memo: <><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h7M9 17h5" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  spv: <><circle cx="5" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><rect x="14" y="9" width="7" height="6" rx="1" /><path d="M7 6c4 0 4 6 7 6M7 18c4 0 4-6 7-6" /></>,
  link: <><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></>,
  doc: <><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6" /></>,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  video: <><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3" /></>,
};
const Icon = ({ name }: { name: string }) => <span className="M-ic"><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg></span>;

const AREAS = ['Team', 'Market', 'Product', 'Traction', 'Financials', 'Legal', 'Round terms', 'Data room'];
const SCORE = 31;
const PER = AREAS.map((_, i) => Math.floor(SCORE / 8) + (i < SCORE % 8 ? 1 : 0));
const Bar = ({ label, v }: { label: string; v: number }) => <div className="M-mbar"><span>{label}</span><i><b style={{ ['--w' as string]: `${(v / 5) * 100}%` }} /></i></div>;
const File = ({ t, n }: { t: string; n: string }) => <div className="M-file"><span className={`L-ft L-ft-${t}`}>{t}</span>{n}</div>;

const FEATURES: { icon: string; title: string; body: string; mini: ReactNode }[] = [
  { icon: 'score', title: 'Scored before listing', body: 'Eight areas, five points each. Founders get a clear fix list, investors get the score up front.',
    mini: <><div className="M-mrow"><b>Investor Ready™</b><span className="M-tag g">{SCORE}/40</span></div>{AREAS.slice(0, 3).map((a, i) => <Bar key={a} label={a} v={PER[i] ?? 0} />)}</> },
  { icon: 'memo', title: 'Analyst-signed memo', body: 'Written the way investors read, with every figure sourced and a named analyst signing it off.',
    mini: <><div className="M-mrow"><b>Investment memo</b><span className="M-tag">Seed</span></div><span className="M-ln" style={{ width: '90%' }} /><span className="M-ln" style={{ width: '70%' }} /><div className="M-mrow"><span className="M-sign">Analyst</span><span className="M-tag g">✓ Signed off</span></div></> },
  { icon: 'lock', title: 'One room per deal', body: 'One-click NDA, then the memo, data room and model in one place. Founders see who opened what.',
    mini: <><div className="M-mrow"><span className="M-sw"><i /></span><b>NDA signed</b></div><File t="MEMO" n="Investment memo" /><File t="XLSX" n="Financial model" /></> },
  { icon: 'chat', title: 'Founder Q&A', body: 'Investors ask, founders answer once, and the answer is pinned for everyone in the room.',
    mini: <><p className="M-q">What does churn look like after month three?</p><p className="M-a"><b>Founder</b> The cohort table is in the data room.</p></> },
  { icon: 'spv', title: 'One SPV per deal', body: "Investors pool into one vehicle, so the founder's cap table carries one line, not fifty.",
    mini: <div className="M-spvmini" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="M-dot3"><i>A</i><i>B</i><i>C</i></span><span className="M-arrow" /><span className="M-tag d">Dealflo SPV</span><span className="M-arrow" /><span className="M-tag">The company</span></div> },
  { icon: 'link', title: 'Paid introductions', body: 'Dealmakers get a tracked link, credit on every introduction and a share when the round closes.',
    mini: <><div className="M-mrow"><b>Your introductions</b></div>{[['Introduced', '✓'], ['In review', '✓'], ['Round closed', 'Paid']].map(([s, v], i) => <div key={s} className="M-mrow M-step"><span><i className="M-n">{i + 1}</i>{s}</span><span className={`M-tag${i === 2 ? ' g' : ''}`}>{v}</span></div>)}</> },
];

const ROWS: { role: Role; id: string; eye: string; title: string; body: string; bullets: [string, string][]; vis: ReactNode }[] = [
  { role: 'founder', id: 'who', eye: 'For founders', title: 'Raise from investors who have already read your memo.', body: 'You bring the company. We make it investor-ready, write it up the way investors want to read it, and run the round with you.',
    bullets: [['A score and a fix list', 'eight areas, five points each, with what to fix first.'], ['A memo investors trust', 'written and signed off by a named analyst.'], ['One clean close', 'every investor in one SPV, nothing moves below the minimum.']],
    vis: <>
      <svg className="M-wire" viewBox="0 0 520 380" aria-hidden="true"><path d="M150 120 C 230 120, 250 200, 330 210" /><path d="M160 290 C 240 300, 300 300, 350 330" /></svg>
      <div className="M-fc" style={{ left: '6%', top: '8%', width: '52%' }}><div className="M-mrow"><b>Scorecard</b><span className="M-tag g">{SCORE}/40</span></div>{AREAS.map((a, i) => <Bar key={a} label={a} v={PER[i] ?? 0} />)}</div>
      <div className="M-fc M-paperc" style={{ right: '5%', top: '30%', width: '38%' }}><b>Example Co. · Seed</b><span className="M-ln" style={{ width: '92%' }} /><span className="M-ln" style={{ width: '76%' }} /><span className="M-ln" style={{ width: '84%' }} /><small>Risks</small><span className="M-ln" style={{ width: '66%' }} /><span className="M-sign">Analyst sign-off</span></div>
      <span className="M-chip" style={{ left: '10%', bottom: '9%' }}>✓ Investor Ready™ earned</span>
    </> },
  { role: 'investor', id: 'who-investor', eye: 'For investors', title: 'Only see deals that have been checked first.', body: 'Every company on Dealflo has passed our review. You get the memo, the data room and the founder, then decide in your own time.',
    bullets: [['Reviewed companies only', 'nothing reaches you without a score and a memo.'], ['Diligence in one room', 'one-click NDA, data room, model and founder Q&A.'], ['SEIS / EIS flagged', 'relief status shown up front on every deal.']],
    vis: <>
      <svg className="M-wire" viewBox="0 0 520 380" aria-hidden="true"><path d="M240 110 C 300 110, 300 170, 360 175" /><path d="M200 250 C 260 260, 280 300, 330 305" /></svg>
      <div className="M-fc" style={{ left: '6%', top: '7%', width: '48%' }}><div className="M-mrow"><span className="M-sw"><i /></span><b>NDA signed</b></div><small className="M-mute">One click · stored against the deal</small></div>
      <div className="M-fc" style={{ right: '5%', top: '22%', width: '44%' }}><div className="M-mrow"><b>Data room</b></div><File t="MEMO" n="Investment memo" /><File t="PDF" n="Pitch deck" /><File t="XLSX" n="Financial model" /><File t="VIDEO" n="Founder pitch" /></div>
      <div className="M-fc" style={{ left: '8%', bottom: '8%', width: '52%' }}><p className="M-q">Who is your lead investor?</p><p className="M-a"><b>Founder</b> Confirmed before the round opened.</p></div>
      <span className="M-chip" style={{ right: '7%', bottom: '12%' }}>◆ SEIS eligible</span>
    </> },
  { role: 'dealmaker', id: 'who-dealmaker', eye: 'For dealmakers', title: 'Turn your network into deals, and get paid when they close.', body: 'You make the introduction. We do the review, the memo, the investor process and the paperwork, and keep you updated at every step.',
    bullets: [['Credit on every introduction', 'logged against your name from day one.'], ['A dashboard for each deal', 'see where every introduction stands.'], ['Paid at close', 'your share when the round you brought completes.']],
    vis: <>
      <svg className="M-wire" viewBox="0 0 520 380" aria-hidden="true"><path d="M180 140 C 250 140, 260 220, 330 225" /></svg>
      <div className="M-fc" style={{ left: '6%', top: '9%', width: '50%' }}><div className="M-mrow"><b>Your referral link</b></div><div className="M-link">dealflo.uk/r/your-name</div><small className="M-mute">Every sign-up is credited to you</small></div>
      <div className="M-fc" style={{ right: '5%', top: '38%', width: '48%' }}><div className="M-mrow"><b>Introductions</b></div>{[['Founder, fintech', 'In review', ''], ['Founder, climate', 'Live', 'b'], ['Angel investor', 'Joined', 'g']].map(([n, s, c]) => <div key={n} className="M-mrow M-step"><span>{n}</span><span className={`M-tag ${c}`}>{s}</span></div>)}</div>
      <span className="M-chip" style={{ left: '9%', bottom: '12%' }}>✓ Paid when the round closes</span>
    </> },
];

const FAQ: [string, string][] = [
  ['What do founders need to send?', 'A pitch deck link, a financial model if you have one, and a few sentences on the company and the round. Share links from Google Drive, DocSend, Dropbox or Notion.'],
  ['How do you review companies?', 'We score every company across eight areas (team, market, product, traction, financials, legal, round terms and data room), five points each. Only companies that pass are listed, with a memo signed off by an analyst.'],
  ['Who can invest?', 'Investors who pass our checks on identity and investor status. We walk you through this on the intro call.'],
  ['How does the SPV work?', 'Investors in a round pool into one special purpose vehicle, which holds the shares. The founder gets one line on the cap table instead of many.'],
  ['What is the minimum close?', 'Each round has a minimum. Until commitments reach it, no investor money moves to the company.'],
  ['Do you handle SEIS and EIS?', 'Every deal shows its SEIS or EIS status up front. Investors should check their own eligibility with a tax adviser.'],
  ['What does it cost?', 'It depends on your role and the round. We go through it on the intro call, and every fee is set out in the documents before anyone commits.'],
  ['Is my information kept private?', 'Material you send is seen only by the Dealflo team. Deal rooms sit behind an NDA, and every view is logged.'],
];

export function LandingBody() {
  return (
    <>
      <div className="M-body">
        <section id="product" className="L-wrap M-sec" aria-label="Why Dealflo">
          <div className="M-head2 L-rv"><span className="M-eye">Why Dealflo</span><h2 className="M-h2">Why founders and investors choose Dealflo</h2><p className="M-lead">Every round reviewed, written up and closed in one place, so nobody wastes a meeting.</p></div>
          <div className="M-grid">
            {FEATURES.map((f) => <article key={f.title} className="M-card L-rv"><Icon name={f.icon} /><h3>{f.title}</h3><p>{f.body}</p><div className="M-mini">{f.mini}</div></article>)}
          </div>
        </section>

        <FeatureMap />

        {ROWS.map((r, i) => (
          <section key={r.role} id={r.id} className={`L-wrap M-row${i % 2 ? ' M-flip' : ''}`} aria-label={r.eye}>
            <div className="M-txt L-rv">
              <span className="M-eye">{r.eye}</span>
              <h2 className="M-h3">{r.title}</h2>
              <p className="M-lead">{r.body}</p>
              <ul className="M-bul">{r.bullets.map(([b, t]) => <li key={b}><b>{b}:</b> {t}</li>)}</ul>
              <BookButton role={r.role} className="L-btn M-btn">Book an intro call →</BookButton>
            </div>
            <div className="L-rv"><div className="M-vis">{r.vis}</div></div>
          </section>
        ))}

        <section className="L-wrap M-also" aria-labelledby="also-h">
          <h2 id="also-h">Also on Dealflo</h2>
          <a href="/for/students" className="M-alsoc"><b>Students</b><span>Learn venture on live deals, with graded analyses, mentors and a certificate.</span><i aria-hidden="true">Read more</i></a>
          <a href="/for/advisors" className="M-alsoc"><b>Advisors</b><span>Lawyers, accountants and CFOs working with founders who are getting ready to raise.</span><i aria-hidden="true">Read more</i></a>
        </section>

        <section id="tax" className="L-wrap M-sec M-taxw" aria-label="Calculators">
          <div className="M-head2 L-rv"><span className="M-eye">Calculators</span><h2 className="M-h2">See what you could save, or earn</h2><p className="M-lead">Investors: see what SEIS or EIS relief could take off your tax bill. It can be carried back a year, so an investment made before 5 April can cut the bill you pay in January. Dealmakers: see what your introductions could pay. Nothing you type leaves this page.</p></div>
          <div className="L-rv"><Calculators /></div>
        </section>

        <section id="how" className="L-wrap M-sec M-howw" aria-label="How it works">
          <div id="book" />
          <div className="M-head2 L-rv"><span className="M-eye">How it works</span><h2 className="M-h2">Start with a 20-minute call</h2><p className="M-lead">Send us your material, then pick a time. We read everything before we meet, so the call is about your deal.</p></div>
          <ol className="M-steps">
            {[['Send your material', 'Deck, model and links for founders. Cheque size and focus for investors. Your network for dealmakers.', 'doc'], ['Pick a time', '20 minutes, at a time that suits you. Weekdays, UK time.', 'cal'], ['Meet the team', 'On Google Meet. We tell you clearly what happens next.', 'video']].map(([t, d, ic], i) => (
              <li key={t} className="M-card L-rv"><Icon name={ic ?? 'doc'} /><span className="M-k">Step {i + 1}</span><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
          <div className="L-ctas" style={{ justifyContent: 'center' }}><BookButton className="L-btn M-btn">Book an intro call →</BookButton></div>
        </section>

        <section id="faq" className="L-wrap M-sec" aria-label="Questions">
          <div className="M-faqw L-rv">
            <h2 className="M-h2" style={{ textAlign: 'center' }}>Frequently asked questions</h2>
            <div className="M-faq">{FAQ.map(([q, a]) => <details key={q} className="M-qa"><summary>{q}<span aria-hidden="true">+</span></summary><p>{a}</p></details>)}</div>
          </div>
        </section>
      </div>

      <section className="M-end" aria-label="Book a call">
        <div className="M-endbg" aria-hidden="true" />
        <div className="L-wrap M-endin">
          <h2 className="L-h">Where private deals get done<span style={{ color: '#E3B341' }}>.</span></h2>
          <p>Founders, investors and dealmakers: start with a 20-minute call.</p>
          <div className="L-ctas" style={{ justifyContent: 'center' }}><BookButton className="L-btn L-gold L-shine">Book an intro call →</BookButton><a className="L-btn L-outline" href="#faq">Read the FAQ</a></div>
          <div className="M-collage" aria-hidden="true">
            <div className="M-gc M-gc1"><span className="M-gk">Intro call</span><b>Tuesday · 10:30</b><small>Google Meet · 20 min</small></div>
            <div className="M-gc M-gc2"><b>Deal pipeline</b><div className="M-kan">{['Applied', 'Reviewed', 'Investor Ready', 'Live'].map((s, k) => <div key={s}><span>{s}</span>{Array.from({ length: 3 - Math.min(k, 2) }, (_, j) => <i key={j} />)}</div>)}</div></div>
            <div className="M-gc M-gc3"><span className="M-gk">Google Calendar</span><b>✓ Synced</b><small>Invites sent</small></div>
          </div>
        </div>
      </section>

      <footer className="M-foot">
        <div className="L-wrap">
          <div className="M-fgrid">
            <div className="M-fbrand"><span className="L-brand"><span className="L-dia" style={{ background: '#C9A227' }} /><span className="L-h" style={{ fontSize: 22, fontWeight: 700, color: '#F2F0EA' }}>Dealflo</span></span><p>The investment platform for UK startups.</p></div>
            <nav aria-label="Platform"><h3>Platform</h3><a href="#product">Why Dealflo</a><a href="#everything">Everything on Dealflo</a><a href="/tax-relief">Tax relief calculator</a><a href="#how">How it works</a><a href="#faq">FAQ</a></nav>
            <nav aria-label="For"><h3>For</h3><a href="#who">Founders</a><a href="#who-investor">Investors</a><a href="#who-dealmaker">Dealmakers</a><a href="/for/students">Students</a><a href="/for/advisors">Advisors</a></nav>
            <nav aria-label="Get started"><h3>Get started</h3><BookButton plain>Book an intro call</BookButton></nav>
          </div>
          <p className="M-risk"><strong>Capital at risk.</strong> Investing in early-stage companies is high risk. You could lose all the money you invest, and shares are illiquid. Dealflo does not give investment advice.</p>
          <span className="M-copy">© {new Date().getFullYear()} Dealflo · dealflo.uk</span>
        </div>
      </footer>
    </>
  );
}
