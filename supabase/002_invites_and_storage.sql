-- ─────────────────────────────────────────────────────────────────────────
-- Leaside Elite Connect — migration 002
-- Invites (admin → parent) + storage for player photos
-- Run AFTER 001_initial_schema.sql.
-- ─────────────────────────────────────────────────────────────────────────

-- ── INVITES ──────────────────────────────────────────────────────────────
create table team_invites (
  id            uuid primary key default gen_random_uuid(),
  token         text unique not null default replace(gen_random_uuid()::text, '-', ''),
  email         text not null,
  role          user_role not null default 'parent',
  club_id       uuid not null references clubs(id) on delete cascade,
  created_by    uuid references profiles(id) on delete set null,
  used_at       timestamptz,
  expires_at    timestamptz not null default (now() + interval '14 days'),
  created_at    timestamptz not null default now()
);
create index team_invites_token_idx on team_invites(token);
create index team_invites_email_idx on team_invites(email);

alter table team_invites enable row level security;

-- Admins manage all invites for their club
create policy invites_admin_all on team_invites
for all using (is_admin()) with check (is_admin());

-- ── HELPER FUNCTIONS (callable by anon for the onboarding flow) ─────────

-- Look up an invite by its (secret) token. Returns null if invalid/expired/used.
create or replace function get_invite(invite_token text)
returns table (
  id            uuid,
  email         text,
  role          user_role,
  club_id       uuid,
  club_name     text,
  expires_at    timestamptz
) as $$
  select
    i.id, i.email, i.role, i.club_id, c.name as club_name, i.expires_at
  from team_invites i
  join clubs c on c.id = i.club_id
  where i.token = invite_token
    and i.used_at is null
    and i.expires_at > now()
  limit 1;
$$ language sql security definer stable;
grant execute on function get_invite(text) to anon, authenticated;

-- Claim an invite: create the player + mark invite used + adjust profile role.
-- Must be called while authenticated as the invited email.
create or replace function claim_invite(
  invite_token       text,
  team_id_arg        uuid,
  parent_full_name   text,
  child_full_name    text,
  child_first_name   text,
  child_jersey       int  default null,
  child_position     text default null,
  child_photo_url    text default null
) returns uuid as $$
declare
  inv         team_invites;
  caller_email text;
  new_player_id uuid;
begin
  -- Get the invite (only valid ones)
  select * into inv from team_invites
  where token = invite_token and used_at is null and expires_at > now();
  if not found then raise exception 'Invite not found, expired, or already used'; end if;

  -- Verify the caller's email matches the invite
  select email into caller_email from auth.users where id = auth.uid();
  if lower(caller_email) <> lower(inv.email) then
    raise exception 'Invite email % does not match logged-in email %', inv.email, caller_email;
  end if;

  -- Set the profile's name + role from the invite
  update profiles
     set full_name = parent_full_name,
         role      = inv.role
   where id = auth.uid();

  -- Create the player record linked to the parent + chosen team
  insert into players (
    team_id, parent_id, full_name, first_name,
    jersey_number, position, photo_url
  ) values (
    team_id_arg, auth.uid(), child_full_name, child_first_name,
    child_jersey, child_position, child_photo_url
  )
  returning id into new_player_id;

  -- Mark invite as used
  update team_invites set used_at = now() where id = inv.id;

  return new_player_id;
end;
$$ language plpgsql security definer;
grant execute on function claim_invite(text, uuid, text, text, text, int, text, text) to authenticated;

-- The above grant requires the EXACT signature, including default-arg types.
-- Re-grant with defaults removed in case the planner picks the parameterless variant.
grant execute on function claim_invite to authenticated;

-- ── STORAGE — player photos bucket ───────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true)
on conflict (id) do nothing;

-- Public read; authenticated upload
do $$ begin
  create policy "player photos readable by anyone" on storage.objects
    for select using (bucket_id = 'player-photos');
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "authed users can upload player photos" on storage.objects
    for insert with check (bucket_id = 'player-photos' and auth.uid() is not null);
exception when duplicate_object then null; end $$;

-- Done. Run the file 'select * from team_invites' to confirm the table exists.
