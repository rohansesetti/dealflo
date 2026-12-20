# Dealflo web (Next.js + TypeScript)

The production version of dealflo.uk. It starts with the homepage and the **apply-then-book** flow. The other pages move across from the prototype (the `index.html` at the repo root) next.

## Run it

```bash
cd web
npm install
cp .env.example .env.local   # then set TEAM_PASSWORD
npm run dev                  # http://localhost:3000
```

* Homepage: `/`
* Team inbox: `/team` (logs in with `TEAM_USER` / `TEAM_PASSWORD`)

Before deploying, run `npm run typecheck` and `npm run build`.

## How it fits together

| Path | What it does |
|---|---|
| `app/page.tsx`, `components/Landing.tsx` | Homepage. It renders on the server, so it's fast and search engines can read it. |
| `components/BookingDialog.tsx` | Step 1: the visitor sends their material. Step 2: they pick a 20-minute slot (UK time, no weekends or bank holidays). |
| `app/api/intake` | Checks and stores the application. Returns a private token that only that visitor holds. |
| `app/api/slots` | Lists free times. Holds no personal data. |
| `app/api/bookings` | Books or moves the call. It needs the visitor's token and refuses double bookings. |
| `app/team`, `app/api/team/*` | Team inbox: set the status, save a Meet link, email it to the person. |
| `lib/store` | Storage contract (`Store`) plus a development adapter. |
| `lib/validation.ts` | Every server-side check on what visitors send. |
| `lib/slots.ts` | Slot rules and UK time handling (GMT/BST). |

## Choosing the database

The app only talks to the `Store` interface in `lib/store/types.ts`, so the backend is the developer's choice:

1. Write `lib/store/<name>.ts`, a class that implements `Store`. `db/schema.sql` is a ready Postgres schema (Supabase, Neon, RDS…).
2. Add it to the switch in `lib/store/index.ts` and set `DEALFLO_STORE=<name>`.

The built-in `memory` store writes to `.data/dealflo.json` for local development. It refuses to run in production.

## Security already in place

* **Server-side checks.** Everything is validated on the server: lengths are capped, control characters stripped and roles and options whitelisted. Links must be `https://`, with no `javascript:` or embedded passwords.
* **Visitor tokens.** Each visitor gets a private random token, and only its hash is stored. Tokens are compared in constant time.
* **Request guards.** Every write checks that it came from this site. There's also a honeypot field for bots and per-IP rate limits.
* **Safe bookings.** Two people can't book the same slot, including when they click at the same moment (a database unique key in production). Slots are re-checked on the server.
* **Team area.** The team inbox needs a login, and stays locked if no password is set. Token hashes never leave the server.
* **Security headers.** Strict Content-Security-Policy, HSTS, no framing, no sniffing and a tight Permissions-Policy.

## Still to do before launch

* **Database.** Add the real database adapter (see above).
* **Login.** Replace the stopgap team login (`middleware.ts`) with a proper auth provider with 2FA. The member area will need this too.
* **Rate limits.** Move them to a shared store (Redis, or your host's) once more than one server runs.
* **Emails.** Send emails on new applications and bookings: confirmation to the visitor, alert to the team.
* **Calendar.** Optionally create the Google Calendar event and Meet link automatically from the team inbox (Google Calendar API).
* **Compliance.** Have every claim and figure on the public pages approved for UK financial promotion rules before going live. The homepage deal card is labelled as an illustrative example for this reason.
* **Port the platform.** Move the rest of the platform across from the prototype: dashboards for each role, deal rooms, NDAs, commitments and the cap table.
