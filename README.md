# Dealflo platform prototype

A working prototype of the Dealflo deal platform: a public homepage, separate workspaces for each role, deal rooms with NDA and commitments, and the communication and rewards features.

## Try it

Open `index.html` in a browser (or turn on GitHub Pages for this repository). Outside Claude the app runs with demo data: you can click through everything, but nothing is saved. Every demo record is marked "Sample".

The live version, with saved data shared between the team, runs as an app inside Claude.

## What's in it

- **Homepage:** "Where private deals get done", with live deals, step-by-step sections for founders, investors and dealmakers, the deal room preview and sign-up.
- **Six roles**, each with its own sidebar (switch from the Role box or the dashboard menu):
  - **Founder:** My Deals, Investor Ready™, Create Deal, Private Deals, Deal Rooms, Company Treasury, Record Spending, Find Advisors, Negotiations, Cap Table, Financials, Analytics, IP Assets, IP Offerings, Royalty Payments.
  - **Investor:** Browse Deals, Shared With Me, Exclusive Deals, Portfolio, Commitments, Investment Companies, Deal Rooms, Leaderboard, Wallet, IP offerings, IP investments, Secondary IP Market, SEIS/EIS Tracker, Certificates, Deal Requests, Investment Thesis.
  - **Investor Relationship Manager (IRM):** Clients, User Management, Contracts, Deals, Pipeline, Deal Rooms, Shared Deals, Private Marketplace, Marketplace Management, Review Queue, Closing Tracker, CRM, Matchmaking, Connections, Touchpoints, Earnings & Commissions, Firm Treasury, Analytics, Reports, Firm Settings, Incoming Requests, IRM Directory.
  - **Advisor:** Applications, Opportunities, Clients, Negotiations, Office Hours, Services & Rates, Invoices, Learning Hub.
  - **Student:** Programs, Deal Analyses, Mentor Sessions, Achievements, Leaderboard, Library, Case Studies.
  - **Dealmaker:** Introductions, Commissions, Playbook.
- **Everyone:** Marketplace, Videos, News, Social Feed, Messages, Calendar, Public Events, Video Call (Google Meet or Jitsi), Notifications, Support, Leaderboard and Rewards, plus ⌘K search.
- **Deal room (investor view):** teaser with sourced key terms, one-click NDA, memo, data room with view tracking, Q&A, live Q&A, your position, who's in the room, commit or soft-circle with checks, and a closing checklist.

## Technical notes

- Single file (`index.html`), plain JavaScript, no build step. `demo-data.js` is only used outside Claude.
- Inside Claude, data is stored in Claude's app database and Google Meet links are created through the connected calendar. A production version on dealflo.uk would swap these for a real database, logins and calendar integration (for example React + Postgres).
- No money moves in this prototype. Taking investor funds needs the regulated setup (FCA permissions or an authorised partner, client money, KYC/AML).

**Capital at risk.** Early-stage investments are illiquid and you may lose everything you invest.

## Production version (Next.js + TypeScript)

The `web/` folder is the production rebuild: a Next.js + TypeScript app with server-side validation, a swappable database layer and security headers. It starts with the homepage and the apply-then-book flow. See `web/README.md` to run it. The prototype in this folder stays as the design and feature reference while the remaining pages move across.
