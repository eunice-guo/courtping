-- =========================================================================
-- CourtPing — full schema (idempotent)
-- Run this whole file in Supabase SQL Editor. Safe to re-run: drops existing
-- CourtPing tables/policies/triggers/functions, then rebuilds.
-- =========================================================================

-- 0. Drop in dependency order -------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.cleanup_stale_presence() cascade;

-- Drop tables (CASCADE removes policies, indexes, FKs)
drop table if exists public.presence cascade;
drop table if exists public.sessions cascade;
drop table if exists public.courts   cascade;
drop table if exists public.profiles cascade;

-- =========================================================================
-- 1. PROFILES
-- =========================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz default now()
);

-- =========================================================================
-- 2. COURTS
-- =========================================================================
create table public.courts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters int default 50,
  total_spots int default 4,
  dwell_minutes int default 15,
  created_at timestamptz default now()
);

insert into public.courts (name, address, latitude, longitude)
values
  ('Murray Park',         '10-38 45th Ave, Long Island City, NY 11101', 40.7473657, -73.9494891),
  ('Hunters Point Park',  '48-21 5th St, Long Island City, NY 11101',   40.7439920, -73.9559900);

-- =========================================================================
-- 3. SESSIONS
-- =========================================================================
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  court_id uuid not null references public.courts(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_minutes int generated always as
    (case when ended_at is not null
      then extract(epoch from (ended_at - started_at))::int / 60
      else null end) stored,
  created_at timestamptz default now()
);

create index on public.sessions (user_id, started_at desc);
create index on public.sessions (court_id, ended_at);

-- Prevent >1 open session per user at the DB level
create unique index idx_one_open_session_per_user
  on public.sessions (user_id)
  where ended_at is null;

-- =========================================================================
-- 4. PRESENCE (current occupants — anonymous count)
-- =========================================================================
create table public.presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  court_id uuid not null references public.courts(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  entered_at timestamptz not null default now()
);

create index on public.presence (court_id);

-- =========================================================================
-- 5. Row Level Security
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.presence enable row level security;
alter table public.courts   enable row level security;

-- Profiles: only own
create policy "own profile read"    on public.profiles
  for select using (auth.uid() = id);
create policy "own profile insert"  on public.profiles
  for insert with check (auth.uid() = id);
create policy "own profile update"  on public.profiles
  for update using (auth.uid() = id);

-- Sessions: only own
create policy "own sessions read"   on public.sessions
  for select using (auth.uid() = user_id);
create policy "own sessions insert" on public.sessions
  for insert with check (auth.uid() = user_id);
create policy "own sessions update" on public.sessions
  for update using (auth.uid() = user_id);

-- Presence: anyone authenticated can read count; user can only write own row
create policy "presence read all"   on public.presence
  for select using (auth.role() = 'authenticated');
create policy "own presence insert" on public.presence
  for insert with check (auth.uid() = user_id);
create policy "own presence update" on public.presence
  for update using (auth.uid() = user_id);
create policy "own presence delete" on public.presence
  for delete using (auth.uid() = user_id);

-- Courts: everyone can read
create policy "courts read all"     on public.courts
  for select using (true);

-- =========================================================================
-- 6. Role grants (required alongside RLS)
-- =========================================================================
grant usage on schema public to anon, authenticated;

grant select on public.courts to anon, authenticated;
grant select, insert, update on public.sessions to authenticated;
grant select, insert, update, delete on public.presence to authenticated;
grant select, insert, update on public.profiles to authenticated;

-- =========================================================================
-- 7. Realtime — publish presence changes
-- =========================================================================
alter publication supabase_realtime add table public.presence;

-- =========================================================================
-- 8. Auto-create profile on signup (+ backfill existing auth.users)
-- =========================================================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill profiles for any existing users (so re-running doesn't orphan you)
insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1))
from auth.users
on conflict (id) do nothing;

-- =========================================================================
-- 9. Stale presence cleanup (>4h)
-- =========================================================================
create or replace function public.cleanup_stale_presence()
returns void as $$
begin
  update public.sessions
  set ended_at = entered_at + interval '4 hours'
  from public.presence
  where sessions.id = presence.session_id
    and presence.entered_at < now() - interval '4 hours'
    and sessions.ended_at is null;

  delete from public.presence
  where entered_at < now() - interval '4 hours';
end;
$$ language plpgsql security definer;
