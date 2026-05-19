-- ─────────────────────────────────────────────────────────────────────────
-- 005 — Message reactions
-- Lets anyone on a team add/remove emoji reactions to messages.
-- One reaction per (message, user, emoji) — toggling the same emoji removes it.
-- ─────────────────────────────────────────────────────────────────────────

create table message_reactions (
  message_id  uuid not null references messages(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  emoji       text not null,
  created_at  timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
create index message_reactions_msg_idx on message_reactions(message_id);

alter table message_reactions enable row level security;

-- Helper to check whether the current user can see/react on a given message.
-- (Reuses the same is_admin / is_team_coach / is_team_parent logic the
-- messages table itself uses, but parameterized on team_id.)
create or replace function can_view_message(msg_id uuid)
returns boolean
language sql security definer stable
as $$
  select exists (
    select 1 from messages m
    where m.id = msg_id
      and (is_admin() or is_team_coach(m.team_id) or is_team_parent(m.team_id))
  );
$$;
grant execute on function can_view_message(uuid) to anon, authenticated;

-- READ: anyone who can see the underlying message can see reactions on it
create policy reactions_read on message_reactions
for select to authenticated using (can_view_message(message_id));

-- WRITE: must be reacting as yourself AND able to see the message
create policy reactions_insert on message_reactions
for insert to authenticated
with check (user_id = auth.uid() and can_view_message(message_id));

create policy reactions_delete on message_reactions
for delete to authenticated
using (user_id = auth.uid());

-- Realtime so reactions show up instantly on everyone's chat
alter publication supabase_realtime add table message_reactions;
