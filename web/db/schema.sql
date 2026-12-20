-- Postgres schema for a production storage adapter (lib/store/postgres.ts implements the Store interface).
-- Works on any Postgres: Supabase, Neon, RDS, Railway...

create table applications (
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
create table bookings (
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
