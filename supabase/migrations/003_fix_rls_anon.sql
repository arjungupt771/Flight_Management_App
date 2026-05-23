-- ============================================================
-- MIGRATION 003 — Fix RLS so flights & seats are readable
-- by both anon and authenticated roles.
--
-- Run this if search shows "Failed to load flights".
-- ============================================================

-- Drop and recreate flights select policy
drop policy if exists "flights_select_all" on public.flights;
create policy "flights_select_all"
  on public.flights for select
  to anon, authenticated
  using (true);

-- Drop and recreate seats select policy
drop policy if exists "seats_select_all" on public.seats;
create policy "seats_select_all"
  on public.seats for select
  to anon, authenticated
  using (true);

-- Grant explicit table-level SELECT to both roles
grant select on public.flights to anon, authenticated;
grant select on public.seats   to anon, authenticated;

-- Grant bookings/passengers/reschedules to authenticated only
grant select, insert, update on public.bookings    to authenticated;
grant select, insert          on public.passengers  to authenticated;
grant select, insert          on public.reschedules to authenticated;

-- Grant execute on core RPCs (defined in 001)
grant execute on function public.reserve_seat   to authenticated;
grant execute on function public.cancel_booking to authenticated;
