# Dealflo web (Next.js + TypeScript)

The production version of dealflo.uk. It has:
- the public homepage with the apply-then-book flow
- member accounts for every role
- the dashboards and tools, moved across from the prototype (`index.html` at the repo root)

## Run it

```bash
cd web
npm install
cp .env.example .env.local   # put your own email in TEAM_EMAILS
npm run dev                  # http://localhost:3000
```

1. Sign up at `/signup` with the email you put in `TEAM_EMAILS`. That account becomes a team (IRM) account.
2. Go to **All deals → Import deals from a file**, or list a deal with the form.
3. Sign up again in another browser as an investor to see the other side.

Before deploying, run `npm run typecheck` and `npm run build`.

## Accounts and roles

| Role | Can do |
|---|---|
| Investor | Marketplace (featured and invite-only deals), deal requests with alerts, NDAs and data rooms, analyst memos, commit and track SPV share, portfolio (re-valued by later rounds), SEIS/EIS tracker and calculator, secondary market, IP royalty offerings and investments |
| Founder | Deals with Investor Ready™ score and fix list, advance assurance status, pitch video, memo drafting, updates and engagement; treasury (burn and runway), financials, cap table with post-round view; IP assets, royalty offerings and payments; find advisors, opportunities, negotiations, invoices |
| Team (IRM) | Everything on every deal, including:<br>• scoring readiness and signing off memos<br>• invite-only deals and invites<br>• later rounds<br>• pipeline and tax-year-end board<br>• outreach<br>• investor demand<br>• matchmaking and CRM<br>• events with guest lists, check-in and follow-ups<br>• member management (roles, suspension, relationship managers)<br>• contracts and connections<br>• grading student analyses<br>• reports |
| Dealmaker | Introductions and payouts, referral link, dealmaker playbook with certificate |
| Advisor | Clients, services and rates, office hours, invoices, negotiations, opportunities, referral link |
| Student | Courses with certificates, graded deal analyses, mentor sessions, case studies, library |

Everyone also gets:
* feed;
* events;
* members directory;
* companies;
* videos, news and library;
* calendar;
* notifications;
* video calls;
* rewards and leaderboards.

Every role gets a dashboard with these:
- a to-do list built from their own data
- private tasks
- quick links
- an 8-week activity chart

### Tax-relief calculator

The public calculator is on the homepage (`#tax`) and at `/tax-relief`, a page to link to from campaign emails. It runs in the browser and sends nothing anywhere. The rules it uses are in `lib/tax.ts`:
* SEIS 50% relief, up to £200k a year;
* EIS 30% relief, up to £1m a year;
* carry-back to the previous tax year;
* relief capped at the tax paid;
* SEIS reinvestment relief;
* EIS deferral.

Have a tax adviser check the wording before a campaign.

### Outreach

Emails open in the team member's own mail app or Gmail with the template filled in, so they are sent from a real inbox and replies come back there. **Mark sent** logs the email and sets the follow-up date. Contacts move along the pipeline on their own:
* applying on the homepage marks them **Call booked**;
* creating an account marks them **Signed up**;
* a firm commitment marks them **Invested**.

Set `NEXT_PUBLIC_SITE_URL` so the `{calculator}` link points at the live site.

### Security

* **Passwords.** Hashed with scrypt and a random salt. Logins are rate-limited per IP and per email, and take the same time whether or not the email exists.
* **Sessions.** Random tokens in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production). Only a hash of the token is stored. Logging out revokes the session on the server.
* **Checks on every request.** Each page and server action checks the session and role (`requireUser`), then validates every field on the server.
  * Links must be `https://`.
  * Ids are pattern-checked.
  * Members can only change their own tasks, notes, holdings and deals.
  * Founders can't publish their own deal.
  * Nobody can make themselves a team member.
* **Data rooms.** Documents open through `/api/docs/[id]`. That route checks the NDA and logs the open.
* **Safe redirects and exports.** Return paths are checked, so actions can't be used for open redirects. CSV exports neutralise formula injection.

### Before launch

* **Investor status wording.** The marketplace only shows deals to investors who confirm they are high net worth, sophisticated or restricted. The statements in `app/(platform)/profile/page.tsx` are plain-English placeholders: **have your compliance adviser supply the exact FCA wording** and any appropriateness test.
* **Database.** Create a Postgres database (Supabase, Neon, RDS or any other), set `DEALFLO_STORE=postgres` and `DATABASE_URL`, then run `npm run db:setup` once. The `memory` store refuses to run in production.
* **Email.** Add email sending for: confirmations, password reset, new messages, booked calls and deal-request alerts (alerts are in-app only for now).
* **Rate limits.** Move them to a shared store once you run more than one server.
* **Still to do.**
  * **Wallet, deposits and withdrawals.** These wait for the payments provider. Commitments say "the team will send payment details" until then.
  * **AI drafting of the investment memo from a deck.** This needs an AI service key. Memos are drafted from the deal's own fields for now, and the analyst edits them.
  * **Compliance review.** Have your compliance adviser review the secondary market, events and public calculator wording before launch: they are financial promotions.

## Code map

| Path | What it holds |
|---|---|
| `app/(auth)` | Sign up, log in, log out |
| `app/(platform)/*` | Member pages, one folder per page; `actions.ts` holds every change a member can make |
| `app/api/docs/[id]`, `app/api/reports` | Tracked document opens, CSV reports |
| `lib/db` | Record types and the swappable `DocStore` (dev: `.data/platform.json`) |
| `lib/auth.ts` | Passwords, sessions, `requireUser` |
| `lib/domain.ts` | Business rules: deal maths, tax relief, matching scores, investor interest, to-dos |
| `lib/store`, `app/api/intake|slots|bookings` | Homepage applications and intro-call booking |
| `lib/tax.ts`, `components/TaxCalculator.tsx`, `app/tax-relief` | SEIS/EIS calculator |
| `lib/requests.ts`, `lib/pipeline.ts` | Deal-request matching, alerts, outreach stage changes |
| `lib/outreach.ts`, `app/api/outreach` | Contact import, templates, outreach CSV |
| `lib/modules.ts`, `app/(platform)/t/[module]` | The list-style tools. Each is a config of fields, roles and visibility, served by one page and one set of actions. To add a tool, add a config. |
| `lib/points.ts` | Points, badges, tiers and referral codes |
| `components/DealExtras.tsx`, `app/(platform)/memo` | Investor Ready™ scoring, advance assurance, invites, later rounds, investment memo |

## Private deal data

This repository is **public**, so no real deal details or documents belong in it. Load real deals with **Import deals from a file**, from a JSON file kept outside the repo. `.data/` is gitignored.

## Design notes

- Typeface: Instrument Sans, loaded with `next/font/google` in `app/(platform)/layout.tsx` and `app/(auth)/layout.tsx`. The build downloads it from Google Fonts once and serves it from the site, so the build machine needs internet access.
- Colours: navy and white do the work. Gold is only used for money going into a round (the round meter, the main "invest" buttons). Green and red only mean status.
- Round meter (`components/RoundMeter.tsx`): gold = committed, hatched gold = soft-circled, navy tick = minimum close. Used on deal cards, the deal page and the founder dashboard.
- Search: ⌘K / Ctrl+K or `/` opens `components/CommandPalette.tsx`, which jumps to any page for the role and any deal the person can open.

## Investor onboarding (FCA high-risk investment rules)

Before an investor sees deal terms, signs an NDA or commits, they complete four steps at `/onboarding`:
1. **Investor status**: certified high net worth, self-certified sophisticated or restricted investor statement.
2. **Identity check**: Stripe Identity (document and selfie) when `STRIPE_SECRET_KEY` is set; results arrive at `/api/identity/webhook` (signed with `STRIPE_WEBHOOK_SECRET`). Otherwise the team verifies ID on a video call and marks it on the Members page.
3. **Appropriateness test**: 6 questions drawn from a bank of 12, answers shuffled, pass mark 5. The first retry is immediate; after that, 24 hours between attempts.
4. **Personalised risk warning and 24-hour cooling-off**: starts when the investor asks to see investments; afterwards they confirm.

The standard risk warning shows on the marketplace and every deal page, with a link to the risk summary at `/risk`. Have a lawyer review the wording and flow before launch.

## Partner firms

Firms sign up as "We're a partner firm" and must choose their industry from a dropdown (it appears only for partner firms), which sets a type (Accountant, R&D and grants, Financial planner, Wealth manager, Law firm, Other). Each type gets its own tools:
- **Clients**: everyone who joined through the firm's page `/p/<slug>`; details only for clients who chose to share. Accountants can download each sharing client's tax pack.
- **Gains finder**: finds clients who can still defer a gain into EIS or use SEIS reinvestment relief. Runs in the browser; nothing is uploaded.
- **R&D cases**: R&D and grants firms pick up founders who asked for help.
- **Campaign kit**: a client email, webinar outline and compliance notes, written for the firm type.
The team records fees owed to firms at `/partners`.

## Also added
- **Tax pack** (`/tax-pack`): an investor's SEIS/EIS position for a tax year, printable, with a CSV download.
- **R&D and grants** (`/rnd`): estimate under the merged scheme or ERIS, HMRC deadlines, grant match funding, hand-off to a partner firm.
- **Accounting software** (`/connections`): Xero (Executive Summary report, which new Xero apps can read without joining the App Partner Program) and QuickBooks (Profit and Loss). Twelve months of income and costs go into Financials. Tokens are encrypted with `INTEGRATION_KEY`.
- **Syndicates** (`/syndicates`): dealmakers start a syndicate (team approves it), accept members, and pick live deals with a note; members are messaged and the deal page shows the syndicate.

## Launch basics

**Email** (Resend). Set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain verified in Resend). The site sends: confirm-your-email at sign-up, password reset links, password-changed and two-step notices, ID check results, request replies, error alerts to admins, and reminders. Without a key nothing is sent; every attempt is still logged in Admin → Site health (recipient and subject only, never the body, because some hold sign-in links).

**Passwords.** `/forgot` emails a one-hour, single-use reset link; resetting signs the member out everywhere. Members can change their password from Profile (needs the current one).

**Two-step login.** Any member can turn it on at `/two-step` with an authenticator app, and gets 10 single-use recovery codes. Team accounts must set it up before they can use the site. Admins can reset it for someone who lost their phone. Needs `INTEGRATION_KEY` (the secret is stored encrypted).

**Reminders.** `vercel.json` calls `/api/cron` every morning at 08:00 UTC with `CRON_SECRET`. It emails investors whose 24-hour wait is over, investors who haven’t finished setting up after two days, people who haven’t confirmed their email after a day, and a summary to admins. Each reminder goes to a person once. Admins can also run it from Site health. For hourly runs (so the cooling-off email arrives on time) use Vercel Pro or any cron service calling the same URL with the header `Authorization: Bearer <CRON_SECRET>`.

**Errors.** `instrumentation.ts` records every server error, grouped, in Admin → Site health, and emails admins the first time each one appears. Members see a friendly page with a reference and a link to report it.

**Visits.** Counted without cookies or identifiers (page and referring site only), so no cookie banner is needed. Add `?utm_source=name` to links you share to see them under Growth.

**Legal pages.** `/terms`, `/privacy`, `/cookies`, `/complaints` are drafts for your lawyer. Company details come from `LEGAL_NAME`, `COMPANY_NUMBER`, `REGISTERED_ADDRESS`, `ICO_NUMBER`, `FCA_STATUS`; gaps show highlighted. Set `LEGAL_REVIEWED=yes` once approved to remove the draft note.

## Admin portal (`/admin`)

For team accounts listed in `ADMIN_EMAILS` (or every team account while it is empty).
- **Overview:** settings still missing before launch, members, investors ready to invest, live deals, money committed, open requests, sign-ups per day, what needs someone today, latest activity.
- **People and access:** every account with email, sign-in and two-step status; resend confirm links, email a reset link, sign out everywhere, reset two-step, suspend.
- **Growth:** page views, sources, sign-ups by source and role, the investor funnel step by step, partner firms bringing people in.
- **Site health:** errors, email log, reminder emails, a notice at the top of every member page, and a switch to pause sign-ups.
- **Activity log:** team sign-ins and every admin, access, ID-check and request change.

## Requests (`/support`)

Members ask the team for something specific: deals that fit them, an introduction, help with a raise, tax certificates, a call, or a problem. Each request is assigned automatically (to the investor’s relationship manager, otherwise the team member with the fewest open requests), gets a reply-by time from its priority (urgent 4 working hours, high 1 working day, normal 2), and is a conversation both sides can add to. The team can reassign, change priority and status, and leave notes only the team sees. Members are emailed at every team reply.

## Deal pages and charts

Investor deal pages show the company's figures as charts: key numbers, revenue by year (forecasts hatched and labelled), monthly revenue and costs from the founder's books (Xero, QuickBooks or typed in; only to investors who signed the NDA, and only if the founder opts in), use of funds in percent and pounds, market size, milestones, team, the Investor Ready™ score by area, and a tax relief illustration. Every chart says where its figures came from and whether a Dealflo analyst has checked them.

At the top sits **the deal in 60 seconds**: a plain-English summary plus the problem, what they do, why now and how they make money. The deck reader writes it from the pitch deck (no hype, no return predictions, company claims attributed to the company); the founder edits it, and the page says whether it was written with AI. Founders can also upload a CSV of monthly revenue, costs and customers, which feeds the monthly chart.

Founders fill these in on their deal page ("Charts on your investor page"). With `ANTHROPIC_API_KEY` set they can upload the pitch deck (or paste a Dropbox or Google Drive link) and the figures are pulled out for them to review; nothing shows to investors until the founder publishes and confirms the figures are accurate. Any edit clears the team's "checked" mark until someone checks again.

## Preview speed

`npm run dev` now uses Turbopack. `npm run preview` builds and serves the production version (fast pages). In Codespaces, `.devcontainer/live.sh` starts the dev server at once, switches to a production build when it's ready, and rebuilds in the background after each new commit.

## Partner tools by industry

Each firm type only gets its own tools (pages check it too, not just the menu):
- **Accountancy and tax / Financial planning / Wealth management:** clients, relief planner, gains finder, tax-year campaign.
- **R&D tax credits and grants:** R&D cases, founders referred, campaign kit.
- **Law firm / Other:** clients (founders), campaign kit.

**Relief planner** (`/partner/calculator`): SEIS and EIS income tax relief across this tax year and last, with carry back ("best year" fills last year's spare tax first, SEIS first), the tax-bill limit, annual limits (SEIS £200k, EIS £1m or £2m with knowledge-intensive companies), SEIS reinvestment relief and EIS deferral of a gain, loss relief at the client's top rate and the worst case. It loads a sharing client's Dealflo investments, saves plans per firm, and produces a plain-English client summary to print as PDF or copy into an email. Rules are in `lib/reliefPlan.ts`; check them each Budget.

## Calculators

All in `lib/calcs.ts` (pure, tested) with screens in `components/calc/`. Each sits with the people who need it:
- **Founders:** Raise calculator (`/calc/raise`): capital in against the package fee, investors in one SPV line, and the sales it would take to earn the same as profit. Package prices appear only here.
- **Dealmakers:** Earnings calculator (`/calc/earnings`): introductions, packages and carry, at the rates in the dealmaker's agreement.
- **Investors:** Returns and tax relief (`/calc/returns`, opens prefilled from a deal page) and Spreading your money (`/calc/portfolio`).
- **Team only:** SeedLegals partnership model (`/admin/seedlegals`), defaulting to the agreed 10% of package fees and 10% of carry. The only calculator that shows Dealflo's own fee.
- The homepage keeps only the SEIS/EIS tax calculator.
