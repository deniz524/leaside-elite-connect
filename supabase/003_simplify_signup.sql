-- ─────────────────────────────────────────────────────────────────────────
-- 003 — Simplify signup
-- Allow newly-signed-up parents to insert their own player row.
-- (Replaces the invite-token + claim_invite() RPC flow.)
-- ─────────────────────────────────────────────────────────────────────────

-- Anyone signed in can create a player row, but only one where they're the parent.
-- Admins/coaches already have broader write access from migration 001.
create policy players_insert_self_as_parent on players
for insert to authenticated
with check (parent_id = auth.uid());

-- Allow parents to update their own kid's record (e.g. fix typos, swap photo).
create policy players_update_own on players
for update to authenticated
using (parent_id = auth.uid())
with check (parent_id = auth.uid());
