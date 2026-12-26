-- Postgres tables for the live site (lib/store/postgres.ts and lib/db/postgres.ts). Create them with: npm run db:setup
-- Safe to run again: it only adds what's missing.
-- Works on any Postgres: Supabase, Neon, RDS, Railway...

create table if not exists applications (
  id           uuid primary key,
  role         text not null check (role in ('founder','investor','dealmaker')),
  name         text not null,
  email        text not null,
  org          text not null default '',
  website      text not null default '',
  linkedin     text not null default '',
  details      jsonb not null default '{}',   -- role-specific fields (stage, deck, ticket, network...)
  status       text not null default 'New' check (status in ('New','Reviewing','Accepted','Declined')),
  token_hash   text not null,                 -- sha256 of the visitor's private token; never the token
  meet_link    text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- One row per booked slot. The unique key is what stops two people booking the same time.
create table if not exists bookings (
  slot            text primary key,            -- UK wall-clock time, e.g. '2026-12-22T10:30'
  application_id  uuid not null unique references applications(id) on delete cascade,
  created_at      timestamptz not null default now()
);

-- bookSlot(appId, slot) in one transaction:
--   delete from bookings where application_id = $1;
--   insert into bookings (slot, application_id) values ($2, $1);   -- unique violation => SlotTakenError
-- If you use Supabase, keep these tables server-only: no anon or authenticated policies, service role from the server.
alter table applications enable row level security;
alter table bookings enable row level security;

-- Platform records (users, sessions, deals, NDAs, commitments, tasks…). The app talks to the DocStore interface
-- in lib/db/types.ts, so lib/db/postgres.ts keeps each record as JSON in one table. If it ever gets slow, move busy
-- collections (users, deals, commits) into their own typed tables later without changing any page.
create table if not exists platform_docs (
  col         text not null,                 -- collection name, e.g. 'deals'
  id          text not null,
  data        jsonb not null,
  seq         bigint generated always as identity,   -- keeps rows in the order they were first added
  updated_at  timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists platform_docs_data on platform_docs using gin (data jsonb_path_ops);   -- list(col, { field: value })
alter table platform_docs enable row level security;   -- server-only access, as above
