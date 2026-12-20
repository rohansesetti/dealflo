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
| Investor | Confirm investor status, browse the marketplace, sign NDAs, open data rooms, ask questions, soft-circle or commit, save and compare deals with private notes, track portfolio values, SEIS/EIS tracker and calculator |
| Founder | Create a deal (draft or submit for review), data room, answer questions, send updates to NDA signers, see investor engagement |
| Team (IRM) | Everything on every deal: approve and publish, closing tracker (funds and certificates), homepage applications, matchmaking, CRM agenda and commission, introductions and payouts, reports with CSV, support desk |
| Dealmaker | Make introductions, track them, request payouts |
| Student | Courses with lesson tracking |
| Advisor | Dashboard, messages and support (more tools to port) |

Every role gets a dashboard with these:
- a to-do list built from their own data
- private tasks
- quick links
- an 8-week activity chart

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
* **Database.** Add an adapter that implements `DocStore` (see `db/schema.sql`: one JSON table works to start). The `memory` store refuses to run in production.
* **Email.** Add email sending for: confirmations, password reset, new messages and booked calls.
* **Rate limits.** Move them to a shared store once you run more than one server.
* **Not ported yet.**
  * company treasury and spending
  * cap table
  * IP royalties
  * wallet and deposits
  * calls, events and videos
  * social feed and rewards
  * advisor engagements and invoices
  * student deal analyses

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

## Private deal data

This repository is **public**, so no real deal details or documents belong in it. Load real deals with **Import deals from a file**, from a JSON file kept outside the repo. `.data/` is gitignored.
