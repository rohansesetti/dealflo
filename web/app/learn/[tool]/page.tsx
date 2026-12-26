import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { PublicFooter, PublicHeader, RiskBar } from '@/components/PublicFrame';
import { End, GuideLinks } from '@/components/Site';
import { Checklist, RaiseTool, ReturnsTool, SpreadTool } from '@/components/Tools';
import { CHECKLISTS, toolById, type ToolId } from '@/lib/tools';

type PageId = Exclude<ToolId, 'tax-calculator'>;
const PAGES: Record<PageId, { h1: string; lede: string; ui: ReactNode; how: [string, string][]; read: string[]; end: [string, string] }> = {
  'raise-calculator': {
    h1: 'How much of your company will a round cost?', lede: 'Put in what you’re raising and what the company is worth today. See who owns what afterwards.', ui: <RaiseTool />,
    how: [['The share you sell', 'The money raised, divided by the valuation after the round.'], ['The option pool', 'Investors often ask for it to be created first, so current shareholders give it up.'], ['Later rounds', 'Each one works the same way. Use your new share as the starting point to see two rounds in a row.']],
    read: ['share-dilution', 'startup-valuation', 'term-sheets'], end: ['Now get the round ready.', 'Create a founder account, add your deck and see what investors would ask about.'],
  },
  'returns-calculator': {
    h1: 'What could you lose, or get back?', lede: 'One investment in one company, with the tax relief worked out for you.', ui: <ReturnsTool />,
    how: [['Income tax relief', 'SEIS gives 50% and EIS gives 30% of what you invest, up to the tax you owe.'], ['Loss relief', 'If you lose money, you may be able to set the loss, after income tax relief, against your income.'], ['A sale', 'Growth on SEIS and EIS shares is free of capital gains tax if you hold them for three years and keep the relief.']],
    read: ['when-a-company-fails', 'getting-your-money-back', 'seis-vs-eis'], end: ['See the risks next to the numbers.', 'Create an investor account and see how we set out each deal.'],
  },
  'spread-calculator': {
    h1: 'What if half your companies fail?', lede: 'Many startups do fail. See what the others would need to return for you to get your money back.', ui: <SpreadTool />,
    how: [['Why the number climbs', 'The more that fail, the more each of the others has to make up for.'], ['Why one company is risky', 'Set the number of companies to one. There’s nothing left to make up for it.'], ['What it leaves out', 'Tax relief and loss relief would soften the losses. Fees would add to them.']],
    read: ['checks-before-you-invest', 'when-a-company-fails', 'share-dilution'], end: ['Look at more than one.', 'Create an investor account and compare deals side by side.'],
  },
  'investor-ready-checklist': {
    h1: 'Is your company ready to raise?', lede: 'These are the eight areas we score. Tick what’s true today, and what’s left is your to-do list.', ui: <Checklist groups={CHECKLISTS['investor-ready-checklist']} done="You’re in good shape. Get it checked by someone else." />,
    how: [], read: ['first-funding-round', 'advance-assurance', 'startup-valuation'], end: ['Want a second opinion?', 'Create a founder account and our team will score your company against the same eight areas.'],
  },
  'investment-checklist': {
    h1: 'Before you invest, can you tick these?', lede: 'Use it on any private deal, including ours. If you can’t tick something, ask before you pay.', ui: <Checklist groups={CHECKLISTS['investment-checklist']} done="You’ve done your homework. It can still go wrong." />,
    how: [], read: ['checks-before-you-invest', 'what-is-an-spv', 'who-can-invest'], end: ['Try it on one of ours.', 'Create an investor account and see how many of these a deal page answers.'],
  },
};

type Props = { params: Promise<{ tool: string }> };
// Don't set dynamicParams = false: any member action clears the page cache, and these pages would then 404 instead of rebuilding.
export const generateStaticParams = () => Object.keys(PAGES).map((tool) => ({ tool }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = toolById((await params).tool), p = t && PAGES[t.id as PageId];
  return t && p ? { title: `${p.h1} · Dealflo`, description: p.lede, alternates: { canonical: t.href } } : {};
}

export default async function ToolPage({ params }: Props) {
  const t = toolById((await params).tool), p = t && PAGES[t.id as PageId];
  if (!t || !p) notFound();
  const signup = `/signup?role=${t.audience}`;
  return (
    <div className="H H-tool">
      <RiskBar />
      <PublicHeader at="/learn" signup={signup} />
      <main>
        <div className="H-w L-tool">
          <nav className="H-crumb" aria-label="Breadcrumb"><a href="/learn">Learn</a><span aria-hidden="true">/</span><a href="/learn#tools">Free tools</a></nav>
          <h1 className="H-d2">{p.h1}</h1>
          <p className="H-lede">{p.lede}</p>
          <p className="H-small no-print">Nothing you enter leaves this page.</p>
          {p.ui}
          {p.how.length > 0 && <ul className="H-three">{p.how.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>}
          <section className="L-read no-print" aria-labelledby="r-h"><h2 className="H-d3" id="r-h">Read next</h2><GuideLinks slugs={p.read} /></section>
        </div>
        <End title={p.end[0]} text={p.end[1]} signup={signup} role={t.audience} />
      </main>
      <PublicFooter />
    </div>
  );
}
