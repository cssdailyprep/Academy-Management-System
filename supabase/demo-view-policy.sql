-- DEPRECATED — DO NOT RUN. Login-only access is now enforced: the app has
-- no signed-out preview/demo-view, and /api/demo-view requires an Active
-- academy member session. This file is kept only as a record of the old
-- optional fallback; running it would reopen public anon reads and must
-- NOT be applied. See supabase/role-rls.sql for the current policies.
--
-- OPTIONAL fallback for the view-only demo link (/api/demo-view).
--
-- Production setup (recommended): set SUPABASE_SERVICE_ROLE_KEY as a
-- Cloudflare Pages secret. The server reads academy_state with that key and
-- only ever returns a small demo-only projection (never the full payload),
-- so no anon-read policy is needed and RLS stays locked to signed-in staff.
--
-- Only run this if you cannot set the service-role key and still want the
-- signed-out demo link to fall back to the anon/publishable key. It allows
-- ANYONE with the public anon key to read the ENTIRE academy_state payload
-- directly from Supabase (students, fees, notes...), not just demos. The
-- /api/demo-view endpoint itself still only returns demo fields, but the
-- underlying table becomes publicly readable. Prefer the service-role setup.
alter table public.academy_state enable row level security;
drop policy if exists "Demo view link can read shared state" on public.academy_state;
create policy "Demo view link can read shared state"
  on public.academy_state
  for select to anon using (true);
