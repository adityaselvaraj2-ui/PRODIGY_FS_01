-- ===========================================================================
-- PRODIGY_FS_01 — Supabase schema
-- Run this in the Supabase SQL editor (Dashboard -> SQL Editor -> New query).
-- ===========================================================================

-- Enable the pgcrypto extension for gen_random_uuid() (usually already on).
create extension if not exists "pgcrypto";

create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  name          text        not null,
  email         text        not null unique,
  password_hash text        not null,
  created_at    timestamptz not null default now()
);

-- Case-insensitive uniqueness safety net for emails (we also lowercase in code).
create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The backend uses the anon key but is the ONLY caller. We keep RLS enabled
-- and DO NOT add permissive policies, so the table is not reachable directly
-- from untrusted clients. If you prefer, use a service-role key on the server
-- instead, which bypasses RLS entirely.
--
-- NOTE: With RLS enabled and no policies, the anon key cannot read/write this
-- table. For this internship build the simplest working setup is to either:
--   (a) use the SERVICE ROLE key on the backend (recommended for prod), or
--   (b) keep the anon key and add the policies below for development.
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;

-- Development-friendly policies for use WITH THE ANON KEY.
-- Remove these (and switch to the service-role key) for a hardened production setup.
drop policy if exists "anon can read users" on public.users;
create policy "anon can read users"
  on public.users for select
  to anon
  using (true);

drop policy if exists "anon can insert users" on public.users;
create policy "anon can insert users"
  on public.users for insert
  to anon
  with check (true);
