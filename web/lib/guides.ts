// The public guides at /guides: short fact articles on SEIS, EIS and raising money.
// To add one, copy an entry, give it a new slug and list its sources. The index, page and sitemap pick it up.
// Keep them factual: no real deals, no forecasts and no "invest now". Check figures against the sources each tax year,
// then change `checked` on that guide.

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { steps: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { example: string };

export type Topic = 'investors' | 'founders' | 'facts';

export interface Guide {
  slug: string;
  title: string;
  /** One or two sentences that answer the title. Shown under it, in the index and in search results. */
  answer: string;
  topic: Topic;
  /** ISO date the facts were last checked against the sources. */
  checked: string;
  body: Block[];
  sources: [string, string][];
  related: string[];
}

export const TOPICS: { id: Topic; name: string; line: string }[] = [
  { id: 'investors', name: 'For investors', line: 'What the reliefs are worth, how to claim them and how they can be lost.' },
  { id: 'founders', name: 'For founders', line: 'Whether your company qualifies, and what HMRC wants to see.' },
  { id: 'facts', name: 'Facts and figures', line: 'The numbers, and what has changed.' },
];

const CHECKED = '2026-12-26';
const INVESTORS: [string, string] = ['HMRC: tax relief for investors using venture capital schemes', 'https://www.gov.uk/guidance/venture-capital-schemes-tax-relief-for-investors'];
const SEIS_HELP: [string, string] = ['HMRC helpsheet HS393: SEIS reliefs (2026)', 'https://www.gov.uk/government/publications/seed-enterprise-investment-scheme-income-tax-and-capital-gains-tax-reliefs-hs393-self-assessment-helpsheet/hs393-seed-enterprise-investment-scheme-income-tax-and-capital-gains-tax-reliefs-2026'];
const EIS_HELP: [string, string] = ['HMRC helpsheet HS341: EIS income tax relief (2026)', 'https://www.gov.uk/government/publications/enterprise-investment-scheme-income-tax-relief-hs341-self-assessment-helpsheet/hs341-enterprise-investment-scheme-income-tax-relief-2026'];
const SEIS_CO: [string, string] = ['HMRC: use SEIS to raise money for your company', 'https://www.gov.uk/guidance/venture-capital-schemes-apply-to-use-the-seed-enterprise-investment-scheme'];
const EIS_CO: [string, string] = ['HMRC: use EIS to raise money for your company', 'https://www.gov.uk/guidance/venture-capital-schemes-apply-for-the-enterprise-investment-scheme'];
const CHANGES: [string, string] = ['HMRC: changes to SEIS, EIS and VCTs from April 2027', 'https://www.gov.uk/government/publications/changes-to-the-seed-enterprise-investment-scheme-enterprise-investment-scheme-and-venture-capital-trusts/changes-to-venture-capital-schemes'];

export const GUIDES: Guide[] = [
  {
    slug: 'seis-vs-eis', topic: 'investors', checked: CHECKED,
    title: 'SEIS or EIS: what is the difference?',
    answer: 'SEIS is for very young companies and gives investors 50% income tax relief. EIS is for larger ones and gives 30%, with much higher limits.',
    body: [
      { p: 'Both schemes reward people for buying new shares in small UK companies that are not listed on a stock exchange. The company has to qualify, and so does the investor.' },
      { h: 'Side by side' },
      { table: { head: ['', 'SEIS', 'EIS'], rows: [
        ['Income tax relief', '50%', '30%'],
        ['Most you can claim on each tax year', '£200,000', '£1m, or £2m if at least £1m goes into knowledge-intensive companies'],
        ['Capital gains you already have', 'Up to half can be exempt', 'Can be put off, not cancelled'],
        ['Growth on the shares', 'Free of capital gains tax if the conditions are met', 'Free of capital gains tax if the conditions are met'],
        ['Shortest holding period', '3 years', '3 years'],
        ['Use against last year’s tax', 'Yes', 'Yes'],
        ['Most a company can raise', '£250,000 in total', '£10m in 12 months and £24m in total, for most companies'],
        ['Company size when shares are issued', 'Fewer than 25 staff and up to £350,000 of assets', 'Fewer than 250 staff and up to £30m of assets'],
      ] } },
      { h: 'Can one company use both?' },
      { p: 'Yes, in the right order. A company usually raises under SEIS first, then EIS. Once it has taken EIS or venture capital trust money, it can no longer use SEIS.' },
      { h: 'Which is riskier?' },
      { p: 'Both are high risk. SEIS companies are younger, so there is usually less to judge them on. The higher relief reflects that. You could lose everything you put in under either scheme.' },
    ],
    sources: [INVESTORS, SEIS_CO, EIS_CO], related: ['how-seis-relief-works', 'when-a-company-fails', 'eis-or-vct'],
  },
  {
    slug: 'how-seis-relief-works', topic: 'investors', checked: CHECKED,
    title: 'How does SEIS income tax relief work?',
    answer: 'You take 50% of what you invested off your income tax bill, up to £200,000 invested each tax year. It can bring the bill down to zero, but no further.',
    body: [
      { h: 'It comes off the bill, not your income' },
      { p: 'Relief is taken straight off the tax you owe. A £10,000 investment is worth up to £5,000, whether you pay tax at 20%, 40% or 45%.' },
      { example: 'Priya invests £20,000 in an SEIS company, so her relief is worth up to £10,000. If her income tax for the year is £30,000, it falls to £20,000. If it is only £8,000, it falls to zero and £2,000 of relief is left over.' },
      { h: 'What happens to relief you can’t use' },
      { p: 'You can’t save it for a later year. You may be able to treat some of the shares as bought in the previous tax year and use it there instead.' },
      { h: 'What the shares must be' },
      { list: ['New shares, issued to you by the company. Buying from another shareholder doesn’t count.', 'Ordinary shares, paid for in full and in cash.', 'Held for at least three years.'] },
      { h: 'If the shares grow' },
      { p: 'When you sell, any gain is free of capital gains tax if you held the shares for at least three years and kept your income tax relief.' },
    ],
    sources: [INVESTORS, SEIS_HELP], related: ['carry-back', 'how-to-claim', 'losing-relief'],
  },
  {
    slug: 'how-to-claim', topic: 'investors', checked: CHECKED,
    title: 'How do you claim SEIS or EIS tax relief?',
    answer: 'Wait for your SEIS3 or EIS3 certificate, then claim on your tax return, through your tax code, or on the claim form inside the certificate.',
    body: [
      { steps: ['Buy the shares. Your relief is based on the date they are issued, not the date you paid.', 'The company sends HMRC a compliance statement. If HMRC agrees, the company can give you a certificate.', 'Claim, using the reference number on the certificate.', 'Keep the certificate. HMRC may ask to see it.'] },
      { h: 'Where to claim' },
      { table: { head: ['Which year', 'How'], rows: [
        ['This tax year', 'Ask HMRC to change your tax code, or adjust your Self Assessment payments. You need the certificate first'],
        ['A year you’re filing a return for', 'On the return, in the “Other tax reliefs” section of the additional information pages'],
        ['A return you’ve already sent', 'Fill in the claim form inside the certificate and send it to HMRC'],
      ] } },
      { p: 'On the return, list each investment with its reference number, the company’s name, the amount and the date the shares were issued.' },
      { h: 'How long you have' },
      { p: 'Up to five years after the 31 January that follows the tax year of the investment.' },
      { example: 'For shares issued in the 2026 to 2027 tax year, the last day to claim is 31 January 2033.' },
    ],
    sources: [INVESTORS, SEIS_HELP, EIS_HELP], related: ['seis3-eis3-certificates', 'carry-back', 'losing-relief'],
  },
  {
    slug: 'seis3-eis3-certificates', topic: 'investors', checked: CHECKED,
    title: 'What are SEIS3 and EIS3 certificates?',
    answer: 'They are the forms that let you claim. The company gives you one after HMRC has approved its share issue, and you can’t claim without it.',
    body: [
      { h: 'Who sends it' },
      { p: 'The company, not HMRC. If you invested through an approved EIS fund, the fund manager sends an EIS5 instead.' },
      { h: 'Why it can take months' },
      { p: 'The company has to pass a milestone before it can even apply.' },
      { table: { head: ['Scheme', 'When the company can apply to HMRC'], rows: [
        ['SEIS', 'After trading for at least four months, or after spending at least 70% of the money raised'],
        ['EIS', 'After the qualifying business has run for at least four months'],
      ] } },
      { p: 'HMRC then reviews the application. A company that hasn’t started trading will take longer to get there.' },
      { h: 'What to check when it arrives' },
      { list: ['Your name and the amount you invested.', 'The date the shares were issued, because it decides the tax year.', 'The unique investment reference number, which you need for your claim.'] },
      { h: 'If it arrives after you’ve filed your return' },
      { p: 'You haven’t missed out. Complete the claim form inside the certificate and send it to HMRC.' },
    ],
    sources: [INVESTORS, SEIS_CO, EIS_CO, SEIS_HELP], related: ['how-to-claim', 'carry-back', 'advance-assurance'],
  },
  {
    slug: 'carry-back', topic: 'investors', checked: CHECKED,
    title: 'Can you use SEIS or EIS against last year’s tax?',
    answer: 'Yes. You can treat some or all of the shares as if they were bought in the previous tax year, and claim the relief there.',
    body: [
      { p: 'This is called carry back. It helps if last year’s bill was bigger, or if you have more relief than this year’s tax can absorb.' },
      { example: 'Sam buys £30,000 of SEIS shares, issued in February 2027. He can claim up to £15,000 against his 2026 to 2027 tax, or carry it back to 2025 to 2026. He can also split it between the two.' },
      { h: 'The rules' },
      { list: ['You can go back one tax year only.', 'The amount has to fit within the earlier year’s limit, along with anything you already claimed for that year.', 'You need enough income tax in the earlier year to use it.', 'You still need the certificate before you claim.'] },
      { h: 'The date that matters' },
      { p: 'The tax year ends on 5 April. What counts is when the shares are issued. Sending the money before 5 April isn’t enough if the shares are issued after it.' },
      { h: 'It doesn’t work for venture capital trusts' },
      { p: 'Relief on a venture capital trust can only be used in the year you bought the shares.' },
    ],
    sources: [SEIS_HELP, EIS_HELP, ['BDO: EIS, SEIS and VCT guide for investors', 'https://www.bdo.co.uk/en-gb/insights/tax/corporate-tax/eis-seis-and-vct-tax-efficient-investments-a-guide-for-investors']], related: ['how-to-claim', 'how-seis-relief-works', 'over-100k'],
  },
  {
    slug: 'capital-gains', topic: 'investors', checked: CHECKED,
    title: 'Can SEIS or EIS reduce capital gains tax?',
    answer: 'SEIS can make up to half of a gain exempt, to a limit of £100,000. EIS lets you put off the tax on a gain until later.',
    body: [
      { p: 'The gain can come from any asset, such as a business, a second home, shares or crypto. These reliefs are on top of income tax relief.' },
      { h: 'SEIS: part of the gain is exempt' },
      { example: 'Aisha makes a £40,000 gain and puts £40,000 into SEIS shares in the same tax year. Half the gain, £20,000, is exempt. At the 24% rate that saves her £4,800.' },
      { list: ['You must also claim SEIS income tax relief on the same shares.', 'The gain has to be made in the same tax year you claim that relief for.', 'If you invest less than the gain, half of what you invested is exempt.'] },
      { h: 'EIS: the tax is put off' },
      { example: 'Tom sells a business and makes a £200,000 gain. He puts £200,000 into EIS shares the next year. He pays no tax on that gain for now, but it comes back when he sells the EIS shares.' },
      { list: ['Invest between one year before and three years after the sale.', 'The gain becomes taxable again if you sell, if the company stops qualifying, or if you move abroad.', 'You can put off a gain even if you’re connected to the company, for example as an employee.'] },
      { h: 'Current rates' },
      { p: 'For 2026 to 2027, most gains are taxed at 18% or 24%, after a tax-free allowance of £3,000. A gain you put off is taxed at whatever rate applies when it comes back.' },
    ],
    sources: [INVESTORS, SEIS_HELP, ['HMRC: Capital Gains Tax rates', 'https://www.gov.uk/capital-gains-tax/rates']], related: ['how-to-claim', 'seis-vs-eis', 'autumn-budget-2026'],
  },
  {
    slug: 'when-a-company-fails', topic: 'investors', checked: CHECKED,
    title: 'What happens if an SEIS or EIS company fails?',
    answer: 'You can lose the money you invested. Loss relief may let you set part of that loss against your income or gains, which softens it but doesn’t remove it.',
    body: [
      { h: 'How loss relief is worked out' },
      { p: 'Your loss is what you invested, minus the income tax relief you kept, minus anything you got back. You multiply that by your tax rate to see what loss relief is worth.' },
      { h: 'If £10,000 goes to zero' },
      { table: { head: ['', 'SEIS', 'EIS'], rows: [
        ['You invested', '£10,000', '£10,000'],
        ['Income tax relief', '£5,000', '£3,000'],
        ['Loss left over', '£5,000', '£7,000'],
        ['Loss relief at 45%', '£2,250', '£3,150'],
        ['What you still lose', '£2,750', '£3,850'],
        ['What you still lose at 40%', '£3,000', '£4,200'],
      ] } },
      { p: 'This assumes you paid enough tax to use every relief in full.' },
      { h: 'Things to know' },
      { list: ['For EIS, the loss can go against income for the year of the loss or the year before.', 'You can set the loss against capital gains instead, which is usually worth less.', 'Setting an SEIS loss against income has its own conditions, so ask an accountant to confirm them.', 'You can still lose thousands of pounds. Relief is no reason to back a company you wouldn’t back without it.'] },
    ],
    sources: [INVESTORS, SEIS_HELP, ['BDO: EIS, SEIS and VCT guide for investors', 'https://www.bdo.co.uk/en-gb/insights/tax/corporate-tax/eis-seis-and-vct-tax-efficient-investments-a-guide-for-investors'], ['HMRC manual: share loss relief', 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm75270']], related: ['seis-vs-eis', 'losing-relief', 'capital-gains'],
  },
  {
    slug: 'losing-relief', topic: 'investors', checked: CHECKED,
    title: 'Who can’t claim SEIS or EIS, and how can you lose the relief?',
    answer: 'You can’t claim if you’re too closely connected to the company. You can lose relief by selling within three years, or if the company breaks the rules.',
    body: [
      { h: 'You can’t claim income tax relief if' },
      { list: ['You, or someone counted as your associate, work for the company. There are exceptions for some directors.', 'You and your associates hold more than 30% of the shares or votes.', 'The investment is guaranteed, or part of a deal to swap investments.'] },
      { h: 'Who counts as an associate' },
      { p: 'Your husband, wife or civil partner, your parents and grandparents, your children and grandchildren, your business partners, and some trustees. Brothers and sisters aren’t on HMRC’s list.' },
      { h: 'Directors' },
      { p: 'SEIS allows directors to claim. EIS generally rules out paid directors, unless the payments are of a kind HMRC permits, such as repaid expenses.' },
      { h: 'How relief is lost later' },
      { list: ['You sell some or all of the shares within three years.', 'You become connected to the company.', 'You receive money or something of value from the company.', 'The company stops meeting the conditions, for example by moving into a trade that doesn’t qualify.'] },
      { p: 'If any of these happens, tell HMRC within 60 days. You may have to pay back some or all of the relief.' },
      { h: 'The part you can’t control' },
      { p: 'A company can lose its status because of something it did, even if you did nothing wrong. It’s worth asking how the company will stay within the rules before you invest.' },
    ],
    sources: [INVESTORS, SEIS_HELP], related: ['when-a-company-fails', 'seis-company-rules', 'how-seis-relief-works'],
  },
  {
    slug: 'nominees-spvs-and-funds', topic: 'investors', checked: CHECKED,
    title: 'Can you claim SEIS or EIS through a nominee, a fund or an SPV?',
    answer: 'Through a nominee, yes, because the shares still count as yours. Through a partnership, no. With an SPV it depends on how it holds the shares, so ask before you invest.',
    body: [
      { p: 'To claim, you have to be the person buying the shares. When a group invests together, what matters is who owns them in the eyes of the law.' },
      { table: { head: ['How the group invests', 'Can you claim?'], rows: [
        ['Each person buys shares directly', 'Yes, if the other conditions are met'],
        ['A nominee holds a set number of shares for each person', 'Yes. HMRC treats the shares as bought by you'],
        ['An EIS or SEIS fund that uses a nominee', 'Yes, on the same basis'],
        ['A partnership or LLP buys the shares', 'No. You own part of the partnership, not particular shares'],
        ['A separate company buys the shares for itself', 'Relief is for individuals who subscribe on their own behalf, so take advice before relying on it'],
      ] } },
      { h: 'What to ask' },
      { list: ['Whose name will be on the SEIS3 or EIS3 certificate? It should be yours.', 'Is a set number of shares held for me alone?', 'Has a tax adviser confirmed that this structure keeps the relief?'] },
      { h: 'Buying jointly' },
      { p: 'If two people buy shares together, HMRC treats each as having put in half, even if one of them paid for everything.' },
    ],
    sources: [['HMRC manual: SEIS and nominees', 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm37040'], ['HMRC manual: EIS, nominees and joint holdings', 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm16040'], ['HMRC manual: who is eligible for EIS relief', 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm10520']], related: ['seis3-eis3-certificates', 'losing-relief', 'how-to-claim'],
  },
  {
    slug: 'eis-or-vct', topic: 'investors', checked: CHECKED,
    title: 'EIS or VCT: how do they compare?',
    answer: 'With EIS you own shares in individual companies and get 30% relief. A venture capital trust is a listed fund of many companies, and its relief fell to 20% in April 2026.',
    body: [
      { table: { head: ['', 'EIS', 'VCT'], rows: [
        ['What you own', 'Shares in one company, or several through a fund', 'Shares in a listed company that invests in many'],
        ['Income tax relief', '30%', '20% (30% before 6 April 2026)'],
        ['Yearly limit', '£1m, or £2m with knowledge-intensive companies', '£200,000'],
        ['Shortest holding period', '3 years', '5 years'],
        ['Use against last year’s tax', 'Yes', 'No'],
        ['Dividends', 'Taxed as normal', 'Tax-free'],
        ['Loss relief', 'Yes', 'No'],
        ['Put off other capital gains', 'Yes', 'No'],
      ] } },
      { h: 'The trade-off' },
      { p: 'A VCT spreads your money across many companies and its shares are listed, although they can still be hard to sell at a fair price. EIS gives more relief, including when a company fails, but your result depends on far fewer companies.' },
      { p: 'Both invest in small companies and both are high risk.' },
    ],
    sources: [INVESTORS, ['HMRC: EIS and VCT changes from April 2026', 'https://www.gov.uk/government/publications/enterprise-investment-scheme-eis-and-venture-capital-trusts-vct-changes/venture-capital-trusts-enterprise-investment-scheme-investment-limit-increase-and-restructure'], ['BDO: EIS, SEIS and VCT guide for investors', 'https://www.bdo.co.uk/en-gb/insights/tax/corporate-tax/eis-seis-and-vct-tax-efficient-investments-a-guide-for-investors']], related: ['seis-vs-eis', 'when-a-company-fails', 'carry-back'],
  },
  {
    slug: 'over-100k', topic: 'investors', checked: CHECKED,
    title: 'Does SEIS help if you earn over £100,000?',
    answer: 'It can cut your tax bill, but it doesn’t bring back your personal allowance. That depends on your income, and SEIS doesn’t change your income.',
    body: [
      { h: 'Why £100,000 matters' },
      { p: 'Above £100,000 of adjusted net income, you lose £1 of your £12,570 personal allowance for every £2 you earn. By £125,140 it has gone. This is why people talk about a 60% tax band.' },
      { h: 'What SEIS and EIS do' },
      { p: 'They take money off the tax you owe at the end. They don’t lower your adjusted net income, so the lost allowance stays lost.' },
      { example: 'Maya earns £110,000, so she has lost £5,000 of her allowance. A £10,000 SEIS investment takes up to £5,000 off her bill. Her allowance is still £5,000 short.' },
      { h: 'What does bring the allowance back' },
      { p: 'Things that lower adjusted net income, such as personal pension contributions and Gift Aid donations. The risks and rules are very different from backing a startup, so an adviser can help you compare them.' },
    ],
    sources: [INVESTORS, ['BDO: tax data guide 2026 to 2027', 'https://www.bdo.co.uk/getmedia/d50c8654-70cc-46b3-ac79-7974932a1db8/BDO-Tax-Data-Guide-2026-27.pdf']], related: ['how-seis-relief-works', 'carry-back', 'when-a-company-fails'],
  },
  {
    slug: 'seis-company-rules', topic: 'founders', checked: CHECKED,
    title: 'Does your company qualify for SEIS?',
    answer: 'It might if it’s a UK company with a new trade under three years old, fewer than 25 staff and no more than £350,000 of assets. It can raise up to £250,000.',
    body: [
      { h: 'The main tests' },
      { list: ['Set up in the UK and not listed on a stock exchange.', 'Carrying out a new qualifying trade, no more than three years old.', 'Fewer than 25 full-time equivalent staff when the shares are issued.', 'No more than £350,000 of gross assets when the shares are issued.', 'Not controlled by another company at any point since it was set up.', 'No EIS or venture capital trust money taken before.'] },
      { h: 'Risk to capital' },
      { p: 'HMRC also looks at the whole picture. The company must aim to grow over the long term, and investors must stand a real chance of losing more than they are likely to gain.' },
      { h: 'The shares' },
      { p: 'They must be ordinary shares, paid for in full and in cash, with no guarantees and no special protection for some investors.' },
      { h: 'Spending the money' },
      { p: 'Spend it within three years, on the qualifying trade, on getting ready for it, or on research and development expected to lead to it.' },
      { h: 'After you raise' },
      { p: 'Once you’ve traded for four months or spent 70% of the money, send HMRC an SEIS1 form. If it’s approved, you can give your investors their SEIS3 certificates. Keep to the rules for at least three years, or your investors can lose their relief.' },
    ],
    sources: [SEIS_CO], related: ['advance-assurance', 'eis-company-rules', 'seis3-eis3-certificates'],
  },
  {
    slug: 'eis-company-rules', topic: 'founders', checked: CHECKED,
    title: 'Does your company qualify for EIS?',
    answer: 'Most unlisted UK trading companies can use it within seven years of their first sale, with fewer than 250 staff and no more than £30m of assets.',
    body: [
      { h: 'The limits since 6 April 2026' },
      { table: { head: ['', 'Most companies', 'Knowledge-intensive'], rows: [
        ['Raised in any 12 months', '£10m', '£20m'],
        ['Raised in total', '£24m', '£40m'],
        ['Assets before the raise', '£30m', '£30m'],
        ['Assets straight after', '£35m', '£35m'],
        ['Staff', 'Fewer than 250', 'Fewer than 500'],
      ] } },
      { p: 'The totals include money raised under SEIS, venture capital trusts and some state aid. Lower limits still apply to certain companies registered in Northern Ireland that trade in goods or electricity.' },
      { h: 'The seven-year rule' },
      { p: 'Your first EIS money normally has to arrive within seven years of your first commercial sale. There are exceptions, such as raising a large amount to enter a new market.' },
      { h: 'Spending the money' },
      { p: 'Spend it within two years of the investment, or of starting to trade if that’s later. It must go towards growing the business, and it can’t be used to buy another one.' },
      { h: 'Raising SEIS and EIS in the same round' },
      { p: 'Issue the SEIS shares first, on an earlier day than the EIS shares. From 6 April 2027 the government plans to let companies issue both on the same day.' },
      { h: 'After you raise' },
      { p: 'You can send HMRC your EIS1 form once the business has run for four months. If it’s approved, you can give your investors their EIS3 certificates.' },
    ],
    sources: [EIS_CO, ['HMRC: EIS and VCT limits from April 2026', 'https://www.gov.uk/government/publications/enterprise-investment-scheme-eis-and-venture-capital-trusts-vct-changes/venture-capital-trusts-enterprise-investment-scheme-investment-limit-increase-and-restructure'], CHANGES], related: ['seis-company-rules', 'advance-assurance', 'autumn-budget-2026'],
  },
  {
    slug: 'advance-assurance', topic: 'founders', checked: CHECKED,
    title: 'What is SEIS and EIS advance assurance?',
    answer: 'It’s HMRC’s view, before you raise, on whether your share issue is likely to qualify. It’s optional, but many investors ask to see it.',
    body: [
      { h: 'What it does and doesn’t tell investors' },
      { list: ['It says the plan you described looks likely to meet the company’s conditions.', 'It doesn’t say that any particular investor will get relief.', 'It isn’t an endorsement of the company, or a sign that it will do well.', 'It only holds if what you told HMRC was complete and stays true.'] },
      { h: 'What to send' },
      { list: ['How much you want to raise, and what you’ll spend it on.', 'Your business plan and financial forecasts.', 'Your latest accounts, if you have any.', 'Your articles of association, and any changes you plan.', 'Your list of current shareholders.', 'The pitch deck or document investors will see.', 'Any agreements with shareholders.'] },
      { h: 'You’ll usually need to name investors' },
      { p: 'HMRC doesn’t accept speculative applications. If you haven’t used one of the schemes before, you must give details of the people who expect to invest.' },
      { h: 'When to apply' },
      { p: 'Before you issue the shares. You can’t apply once they’ve been issued.' },
      { h: 'How often it’s approved' },
      { p: 'HMRC received 4,085 SEIS applications in 2025 to 2026 and had approved 3,090 of them, or 76%, when it published the figures.' },
    ],
    sources: [['HMRC: apply for advance assurance', 'https://www.gov.uk/guidance/venture-capital-schemes-apply-for-advance-assurance'], ['HMRC manual: advance assurance overview', 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm60010'], ['HMRC: EIS and SEIS statistics, May 2026', 'https://www.gov.uk/government/statistics/enterprise-investment-scheme-and-seed-enterprise-investment-scheme-may-2026/enterprise-investment-scheme-and-seed-enterprise-investment-scheme-2026']], related: ['seis-company-rules', 'eis-company-rules', 'seis-eis-in-numbers'],
  },
  {
    slug: 'seis-eis-in-numbers', topic: 'facts', checked: CHECKED,
    title: 'SEIS and EIS in numbers',
    answer: 'In 2024 to 2025, 2,430 companies raised £276m under SEIS and 3,735 raised £1,575m under EIS, according to HMRC.',
    body: [
      { h: 'Money raised in 2024 to 2025' },
      { table: { head: ['', 'SEIS', 'EIS'], rows: [
        ['Companies raising', '2,430', '3,735'],
        ['Total raised', '£276m', '£1,575m'],
        ['Average for each company', 'About £114,000', 'About £422,000'],
        ['Companies raising for the first time', 'About 1,775', '1,145'],
        ['Raised by first-timers', '£229m', '£333m'],
      ] } },
      { p: 'Some companies raised under both schemes, so the two columns overlap. We worked out the averages from HMRC’s totals.' },
      { h: 'Advance assurance in 2025 to 2026' },
      { table: { head: ['', 'SEIS', 'EIS'], rows: [['Applications received', '4,085', '3,310'], ['Approved so far', '3,090 (76%)', '2,365 (72%)']] } },
      { p: 'HMRC was still working through some of these when it published the figures.' },
      { h: 'What the numbers don’t show' },
      { p: 'They count money going in, not how investors did afterwards. A company raising under SEIS or EIS can still fail.' },
    ],
    sources: [['HMRC: EIS and SEIS statistics, May 2026', 'https://www.gov.uk/government/statistics/enterprise-investment-scheme-and-seed-enterprise-investment-scheme-may-2026/enterprise-investment-scheme-and-seed-enterprise-investment-scheme-2026']], related: ['advance-assurance', 'seis-vs-eis', 'autumn-budget-2026'],
  },
  {
    slug: 'autumn-budget-2026', topic: 'facts', checked: CHECKED,
    title: 'What did the Autumn Budget 2026 change for SEIS and EIS?',
    answer: 'The relief rates and limits stayed the same. The changes are small technical fixes from April 2027, plus bigger changes to the tax on selling a business.',
    body: [
      { h: 'What stayed the same' },
      { list: ['SEIS relief at 50% and EIS relief at 30%.', 'The SEIS limit of £250,000 for each company.', 'The higher EIS company limits that began in April 2026.', 'The main capital gains tax rates of 18% and 24%.'] },
      { h: 'What is planned from 6 April 2027' },
      { table: { head: ['Change', 'What it means'], rows: [
        ['SEIS and EIS shares on the same day', 'Companies will be able to issue both on one day without losing relief'],
        ['Business Asset Disposal Relief', 'The lifetime limit falls from £1m to £500,000. The rate stays at 18%'],
        ['Founders’ Relief', 'A new 10% capital gains tax rate for qualifying founders, on up to £10m of lifetime gains'],
      ] } },
      { p: 'These are plans until they become law, so the detail could change.' },
      { h: 'If you’re selling a business' },
      { p: 'The date you sell may affect how much tax you pay. Speak to a tax adviser early, before you agree terms.' },
    ],
    sources: [CHANGES, ['KPMG: Autumn Budget 2026', 'https://kpmg.com/uk/en/budget.html'], ['Johnston Carmichael: Autumn Budget 2026', 'https://johnstoncarmichael.com/budget/autumn-budget-2026/'], ['Real Business: SEIS and EIS after the Budget', 'https://realbusiness.co.uk/seis-and-eis/']], related: ['capital-gains', 'eis-company-rules', 'seis-eis-in-numbers'],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
