-- ─────────────────────────────────────────────────────────────────────────
-- Leaside Elite Connect — initial schema
-- Paste into Supabase SQL Editor and click Run.
-- ─────────────────────────────────────────────────────────────────────────

-- ── ENUMS ────────────────────────────────────────────────────────────────
create type user_role  as enum ('admin', 'head_coach', 'coach', 'parent');
create type event_type as enum ('practice', 'game');
create type rsvp       as enum ('going', 'maybe', 'not_going');

-- ── CLUBS ────────────────────────────────────────────────────────────────
-- One row for now (Leaside Elite SC); table exists so multi-club is possible later.
create table clubs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,
  logo_url    text,
  created_at  timestamptz not null default now()
);

-- ── USERS (profile rows tied to auth.users) ──────────────────────────────
-- Supabase Auth creates rows in auth.users; we mirror profile data here.
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  club_id     uuid not null references clubs(id) on delete cascade,
  full_name   text not null,
  email       text not null,
  role        user_role not null default 'parent',
  avatar_url  text,
  created_at  timestamptz not null default now()
);
create index profiles_club_idx on profiles(club_id);
create index profiles_role_idx on profiles(role);

-- ── TEAMS ────────────────────────────────────────────────────────────────
create table teams (
  id          uuid primary key default gen_random_uuid(),
  club_id     uuid not null references clubs(id) on delete cascade,
  name        text not null,
  age_group   text not null,            -- e.g. 'U10'
  season      text,                     -- e.g. '2025-26'
  created_at  timestamptz not null default now()
);
create index teams_club_idx on teams(club_id);

-- Coach ↔ Team many-to-many (a coach can run multiple teams; team can have many coaches)
create table team_coaches (
  team_id    uuid not null references teams(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  is_head    boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- ── PLAYERS (kids) ───────────────────────────────────────────────────────
create table players (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references teams(id) on delete cascade,
  parent_id     uuid references profiles(id) on delete set null,  -- the parent account
  full_name     text not null,
  first_name    text not null,
  jersey_number int,
  position      text,
  photo_url     text,
  -- Stats (denormalized for v1 simplicity; can split out later)
  games_played    int not null default 0,
  attendance_pct  int not null default 0,
  goals           int not null default 0,
  assists         int not null default 0,
  effort_rating   numeric(3,1) not null default 0,
  points          int not null default 0,
  -- FIFA-style attributes (optional, JSON to keep flexible)
  attributes      jsonb,
  created_at      timestamptz not null default now()
);
create index players_team_idx   on players(team_id);
create index players_parent_idx on players(parent_id);

-- ── EVENTS ───────────────────────────────────────────────────────────────
create table events (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references teams(id) on delete cascade,
  type        event_type not null,
  title       text not null,
  starts_at   timestamptz not null,    -- combined date+time (timezone aware)
  location    text not null,
  opponent    text,                    -- for games
  notes       text,
  created_by  uuid references profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index events_team_starts_idx on events(team_id, starts_at desc);

-- RSVPs as a normalized join table (way better than the JSON map we had in demo)
create table event_rsvps (
  event_id    uuid not null references events(id) on delete cascade,
  player_id   uuid not null references players(id) on delete cascade,
  status      rsvp not null,
  responded_by uuid references profiles(id) on delete set null,
  responded_at timestamptz not null default now(),
  primary key (event_id, player_id)
);

-- ── BADGES ───────────────────────────────────────────────────────────────
create table badges (
  id          uuid primary key default gen_random_uuid(),
  club_id     uuid not null references clubs(id) on delete cascade,
  name        text not null,
  icon        text not null,         -- emoji or icon name
  description text,
  created_at  timestamptz not null default now()
);

create table player_badges (
  player_id   uuid not null references players(id) on delete cascade,
  badge_id    uuid not null references badges(id) on delete cascade,
  awarded_by  uuid references profiles(id) on delete set null,
  awarded_at  timestamptz not null default now(),
  primary key (player_id, badge_id)
);

-- ── CHAT (team messages) ─────────────────────────────────────────────────
create table messages (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references teams(id) on delete cascade,
  sender_id   uuid not null references profiles(id) on delete cascade,
  body        text not null check (length(body) > 0 and length(body) <= 5000),
  created_at  timestamptz not null default now()
);
create index messages_team_created_idx on messages(team_id, created_at desc);

-- ── CONTENT FEED (club-wide articles) ───────────────────────────────────
create table feed_items (
  id            uuid primary key default gen_random_uuid(),
  club_id       uuid not null references clubs(id) on delete cascade,
  title         text not null,
  excerpt       text,
  body          text,
  cover_url     text,
  read_minutes  int default 3,
  published_at  timestamptz not null default now(),
  author_id     uuid references profiles(id) on delete set null
);
create index feed_items_club_pub_idx on feed_items(club_id, published_at desc);

-- ─────────────────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- Lock everything down. Then add policies per role.
-- ─────────────────────────────────────────────────────────────────────────

alter table clubs          enable row level security;
alter table profiles       enable row level security;
alter table teams          enable row level security;
alter table team_coaches   enable row level security;
alter table players        enable row level security;
alter table events         enable row level security;
alter table event_rsvps    enable row level security;
alter table badges         enable row level security;
alter table player_badges  enable row level security;
alter table messages       enable row level security;
alter table feed_items     enable row level security;

-- Helper: check if current user is club admin
create or replace function is_admin() returns boolean as $$
  select exists(
    select 1 from profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Helper: check if current user is coach (any kind) of a given team
create or replace function is_team_coach(team uuid) returns boolean as $$
  select exists(
    select 1 from team_coaches
    where team_id = team and user_id = auth.uid()
  );
$$ language sql security definer stable;

-- Helper: check if current user is parent of any player on a given team
create or replace function is_team_parent(team uuid) returns boolean as $$
  select exists(
    select 1 from players
    where team_id = team and parent_id = auth.uid()
  );
$$ language sql security definer stable;

-- ── POLICIES ─────────────────────────────────────────────────────────────

-- CLUBS: everyone in the club can read; only admins can change
create policy clubs_read on clubs for select using (
  exists (select 1 from profiles where id = auth.uid() and club_id = clubs.id)
);
create policy clubs_write on clubs for all using (is_admin()) with check (is_admin());

-- PROFILES: a user can read their own profile; admins read all; coaches read team members
create policy profiles_read_self  on profiles for select using (id = auth.uid());
create policy profiles_read_admin on profiles for select using (is_admin());
create policy profiles_update_self on profiles for update using (id = auth.uid());
create policy profiles_admin_all   on profiles for all using (is_admin()) with check (is_admin());

-- TEAMS: readable by anyone in the club; writable by admins
create policy teams_read on teams for select using (
  exists (select 1 from profiles where id = auth.uid() and club_id = teams.club_id)
);
create policy teams_write on teams for all using (is_admin()) with check (is_admin());

-- TEAM_COACHES: readable to club members; writable by admins
create policy team_coaches_read on team_coaches for select using (
  exists (select 1 from profiles where id = auth.uid())
);
create policy team_coaches_write on team_coaches for all using (is_admin()) with check (is_admin());

-- PLAYERS: parents see own kid + roster basics; coaches/admins see full data
create policy players_read on players for select using (
  is_admin()
  or is_team_coach(team_id)
  or parent_id = auth.uid()
  or exists (
    -- any club member sees the basic roster (we'll filter columns at query time)
    select 1 from profiles p, teams t
    where p.id = auth.uid() and t.id = players.team_id and t.club_id = p.club_id
  )
);
create policy players_write_admin on players for all using (is_admin()) with check (is_admin());
create policy players_write_coach on players for update using (is_team_coach(team_id));

-- EVENTS: any team member (parent/coach/admin) can read; coaches+admins write
create policy events_read on events for select using (
  is_admin() or is_team_coach(team_id) or is_team_parent(team_id)
);
create policy events_write on events for all using (
  is_admin() or is_team_coach(team_id)
) with check (
  is_admin() or is_team_coach(team_id)
);

-- RSVPS: parents can rsvp their own kid; coaches/admins can manage all
create policy rsvps_read on event_rsvps for select using (
  is_admin()
  or exists (
    select 1 from players p where p.id = event_rsvps.player_id
    and (p.parent_id = auth.uid() or is_team_coach(p.team_id))
  )
);
create policy rsvps_write on event_rsvps for all using (
  is_admin()
  or exists (
    select 1 from players p where p.id = event_rsvps.player_id
    and (p.parent_id = auth.uid() or is_team_coach(p.team_id))
  )
) with check (
  is_admin()
  or exists (
    select 1 from players p where p.id = event_rsvps.player_id
    and (p.parent_id = auth.uid() or is_team_coach(p.team_id))
  )
);

-- BADGES: readable to club members; writable by admins
create policy badges_read  on badges for select using (
  exists (select 1 from profiles where id = auth.uid() and club_id = badges.club_id)
);
create policy badges_write on badges for all using (is_admin()) with check (is_admin());

-- PLAYER_BADGES: same visibility as players; awarded by admin/coach
create policy player_badges_read on player_badges for select using (
  exists (select 1 from players p where p.id = player_badges.player_id and (
    is_admin() or is_team_coach(p.team_id) or p.parent_id = auth.uid()
  ))
);
create policy player_badges_write on player_badges for all using (
  exists (select 1 from players p where p.id = player_badges.player_id and (
    is_admin() or is_team_coach(p.team_id)
  ))
) with check (
  exists (select 1 from players p where p.id = player_badges.player_id and (
    is_admin() or is_team_coach(p.team_id)
  ))
);

-- MESSAGES: only team members (parent/coach/admin) can read & write
create policy messages_read on messages for select using (
  is_admin() or is_team_coach(team_id) or is_team_parent(team_id)
);
create policy messages_insert on messages for insert with check (
  sender_id = auth.uid()
  and (is_admin() or is_team_coach(team_id) or is_team_parent(team_id))
);
create policy messages_update_own on messages for update using (sender_id = auth.uid());
create policy messages_delete on messages for delete using (
  sender_id = auth.uid() or is_admin()
);

-- FEED ITEMS: readable to club members; writable by admins
create policy feed_read  on feed_items for select using (
  exists (select 1 from profiles where id = auth.uid() and club_id = feed_items.club_id)
);
create policy feed_write on feed_items for all using (is_admin()) with check (is_admin());

-- ─────────────────────────────────────────────────────────────────────────
-- REALTIME — turn on for chat
-- ─────────────────────────────────────────────────────────────────────────
alter publication supabase_realtime add table messages;

-- ─────────────────────────────────────────────────────────────────────────
-- TRIGGER: auto-create a profile row when a new auth.users row is created
-- ─────────────────────────────────────────────────────────────────────────
create or replace function handle_new_user()
returns trigger as $$
declare
  default_club_id uuid;
begin
  -- Use the first club as default (we'll have only Leaside Elite SC for v1)
  select id into default_club_id from clubs order by created_at asc limit 1;

  insert into profiles (id, club_id, full_name, email, role)
  values (
    new.id,
    default_club_id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'parent')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────
-- SEED — create the club + first admin invite
-- ─────────────────────────────────────────────────────────────────────────
insert into clubs (name, slug, logo_url) values
  ('Leaside Elite SC', 'leaside-elite', 'https://leasideelitesc.com/logo.png');

-- Done. Confirm by clicking "Table Editor" in the Supabase sidebar — you should
-- see all 11 tables created above.
