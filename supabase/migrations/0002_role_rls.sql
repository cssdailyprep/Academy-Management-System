-- Authorized-only Row Level Security for SYB Hedayat Academy Desk.
-- Run in the Supabase SQL Editor AFTER supabase/schema.sql.
--
-- Login-only access: nobody can read or write academy data without an
-- authorized sign-in. A Supabase Auth account alone is NOT enough — the
-- user must also have an Active row in academy_members (created/changed
-- by an Admin in Staff Access, which writes through the members API).
--   * academy_state SELECT: only Active members (any role, incl. Viewer).
--   * academy_state WRITE : only Active write-capable roles
--     (Admin/Manager/Attendance/Teacher). Viewer can never write.
--   * academy_members SELECT: only Active members (staff directory view).
--   * academy_members WRITE : only Active Admins (direct SQL); the Staff
--     Access UI/API uses the service role and enforces the same rule.
-- There is deliberately NO anon policy: signed-out/Preview/demo-link
-- visitors get nothing from the database at all.
--
-- Note: academy_state is a single shared JSON payload, so RLS gates access
-- to the whole payload; finer per-section permissions (finance, delete,
-- backups, ...) are enforced in the app + AI + API layers.

-- Helper: is the current JWT user an Active academy member (any role)?
create or replace function public.academy_member_is_active()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.academy_members m
    where m.user_id = auth.uid()
      and m.status = 'Active'
  );
$$;

-- Helper: is the current JWT user an active member with a write-capable
-- role (anything except Viewer)?
create or replace function public.academy_member_can_write()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.academy_members m
    where m.user_id = auth.uid()
      and m.status = 'Active'
      and m.role in ('Admin', 'Manager', 'Attendance', 'Teacher')
  );
$$;

-- Helper: is the current JWT user an active Admin?
create or replace function public.academy_member_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.academy_members m
    where m.user_id = auth.uid()
      and m.status = 'Active'
      and m.role = 'Admin'
  );
$$;

grant execute on function public.academy_member_is_active() to authenticated;
grant execute on function public.academy_member_can_write() to authenticated;
grant execute on function public.academy_member_is_admin() to authenticated;

-- academy_state: authorized members read; write-capable active members write.
drop policy if exists "Academy team can read shared state" on public.academy_state;
create policy "Academy team can read shared state" on public.academy_state
  for select to authenticated
  using (public.academy_member_is_active());

drop policy if exists "Academy team can write shared state" on public.academy_state;
create policy "Academy team can write shared state" on public.academy_state
  for all to authenticated
  using (public.academy_member_can_write())
  with check (public.academy_member_can_write());

-- academy_members: active members may read the team directory; only Admins
-- may change it directly (the members API uses the service role regardless).
drop policy if exists "Members can read team directory" on public.academy_members;
create policy "Members can read team directory" on public.academy_members
  for select to authenticated
  using (public.academy_member_is_active());

drop policy if exists "Members can manage team directory" on public.academy_members;
create policy "Members can manage team directory" on public.academy_members
  for all to authenticated
  using (public.academy_member_is_admin())
  with check (public.academy_member_is_admin());

-- zoom_events: read for Active members only; writes stay service-role only
-- (webhook), so no write policy is created.
drop policy if exists "Academy team can read Zoom events" on public.zoom_events;
create policy "Academy team can read Zoom events" on public.zoom_events
  for select to authenticated
  using (public.academy_member_is_active());
