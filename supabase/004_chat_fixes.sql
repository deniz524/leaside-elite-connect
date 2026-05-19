-- ─────────────────────────────────────────────────────────────────────────
-- 004 — Chat fixes
-- Let any authenticated user read basic profile info (so chat can show
-- sender names + roles for everyone on the team).
-- ─────────────────────────────────────────────────────────────────────────

-- Replace the narrow self-only read policy with one that lets any signed-in
-- user see basic profile info. Profiles only contain name/email/role/avatar,
-- nothing sensitive — and this is necessary for chat to display sender names.
drop policy if exists profiles_read_self  on profiles;
drop policy if exists profiles_read_admin on profiles;

create policy profiles_read_authed on profiles
for select to authenticated using (true);
