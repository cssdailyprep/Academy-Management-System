-- Role-aware Row Level Security for SYB Hedayat Academy Desk.
-- Run in the Supabase SQL Editor AFTER supabase/schema.sql.
--
-- Goal: the database itself (not just the UI) enforces each signed-in
-- member's role. A Viewer (or Disabled/Invited member, or anyone without an
-- active academy_members row) can read but NEVER write. Active Admin /
-- Manager / Attendance / Teacher members can write shared state; finer
-- per-section permissions (finance, delete, backups, ...) are enforced in
-- the app + AI layer, and staff management stays Admin-only server-side.
--
-- Note: academy_state is a single shared JSON payload, so per-table RLS is
-- not possible without splitting tables. The write gate below blocks the
-- most dangerous class of abuse (view-only/disabled accounts writing at
-- all); the app additionally blocks Viewer writes before they are sent.

-- Helper: is the current JWT user an active academy member with a
-- write-capable role (anything except Viewer)?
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

grant execute on function public.academy_member_can_write() to authenticated;
grant execute on function public.academy_member_is_admin() to authenticated;

-- academy_state: every signed-in member may read; only write-capable
-- active members may insert/update/delete.
drop policy if exists "Academy team can write shared state" on public.academy_state;
create policy "Academy team can write shared state" on public.academy_state
  for all to authenticated
  using (public.academy_member_can_write())
  with check (public.academy_member_can_write());

-- academy_members: members may read the team directory; only Admins may
-- change it directly (the members API uses the service role regardless).
drop policy if exists "Members can manage team directory" on public.academy_members;
create policy "Members can manage team directory" on public.academy_members
  for all to authenticated
  using (public.academy_member_is_admin())
  with check (public.academy_member_is_admin());

-- zoom_events: read for signed-in members (unchanged); writes stay
-- service-role only (webhook), so no write policy is created.
