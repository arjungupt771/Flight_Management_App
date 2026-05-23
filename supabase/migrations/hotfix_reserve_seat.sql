-- ============================================================
-- HOTFIX: Fix advisory lock key in reserve_seat RPC
-- UUID dashes were causing "not a valid hexadecimal digit" error.
-- Run this in Supabase SQL Editor to fix the live function.
-- ============================================================

create or replace function public.reserve_seat(
  p_flight_id   uuid,
  p_seat_id     uuid,
  p_user_id     uuid,
  p_total_price numeric,
  p_pnr_code    text
)
returns json
language plpgsql
security definer
as $$
declare
  v_seat        public.seats%rowtype;
  v_booking     public.bookings%rowtype;
  v_lock_key    bigint;
begin
  -- Strip UUID dashes before hex cast to avoid "not a valid hexadecimal digit" error
  v_lock_key := ('x' || substr(replace(p_seat_id::text, '-', ''), 1, 16))::bit(64)::bigint;

  -- Acquire session-level advisory lock (blocks concurrent calls for same seat)
  perform pg_advisory_xact_lock(v_lock_key);

  -- Re-check seat availability inside the lock
  select * into v_seat
  from public.seats
  where id = p_seat_id
    and flight_id = p_flight_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Seat not found');
  end if;

  if not v_seat.is_available then
    return json_build_object('success', false, 'error', 'Seat is no longer available');
  end if;

  -- Mark seat unavailable
  update public.seats
  set is_available = false
  where id = p_seat_id;

  -- Create booking
  insert into public.bookings (user_id, flight_id, seat_id, total_price, pnr_code)
  values (p_user_id, p_flight_id, p_seat_id, p_total_price, p_pnr_code)
  returning * into v_booking;

  return json_build_object(
    'success', true,
    'booking', row_to_json(v_booking)
  );
end;
$$;
