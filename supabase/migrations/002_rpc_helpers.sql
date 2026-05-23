-- ============================================================
-- MIGRATION 002 — HELPER RPC FUNCTIONS
-- ============================================================

-- ============================================================
-- RPC: GET USER BOOKINGS (with joined flight, seat, passengers)
-- Avoids complex client-side joins; respects RLS via security invoker
-- ============================================================

create or replace function public.get_my_bookings()
returns json
language plpgsql
security invoker  -- runs as calling user, so RLS applies
as $$
declare
  v_result json;
begin
  select json_agg(
    json_build_object(
      'id',           b.id,
      'pnr_code',     b.pnr_code,
      'status',       b.status,
      'total_price',  b.total_price,
      'booked_at',    b.booked_at,
      'flight_id',    b.flight_id,
      'seat_id',      b.seat_id,
      'flight', json_build_object(
        'id',           f.id,
        'flight_no',    f.flight_no,
        'origin',       f.origin,
        'destination',  f.destination,
        'departs_at',   f.departs_at,
        'arrives_at',   f.arrives_at,
        'aircraft_type',f.aircraft_type,
        'status',       f.status,
        'base_price',   f.base_price
      ),
      'seat', json_build_object(
        'id',           s.id,
        'seat_number',  s.seat_number,
        'class',        s.class,
        'is_available', s.is_available,
        'extra_fee',    s.extra_fee
      ),
      'passengers', (
        select json_agg(json_build_object(
          'id',           p.id,
          'full_name',    p.full_name,
          'nationality',  p.nationality,
          'dob',          p.dob
          -- passport_no intentionally excluded from this view
        ))
        from public.passengers p
        where p.booking_id = b.id
      ),
      'reschedules', (
        select json_agg(json_build_object(
          'id',             r.id,
          'old_flight_id',  r.old_flight_id,
          'new_flight_id',  r.new_flight_id,
          'requested_at',   r.requested_at,
          'fee_charged',    r.fee_charged
        ))
        from public.reschedules r
        where r.booking_id = b.id
      )
    ) order by b.booked_at desc
  )
  into v_result
  from public.bookings b
  join public.flights  f on f.id = b.flight_id
  join public.seats    s on s.id = b.seat_id
  where b.user_id = auth.uid();

  return coalesce(v_result, '[]'::json);
end;
$$;

-- ============================================================
-- RPC: GET ALTERNATIVE FLIGHTS FOR RESCHEDULE
-- Returns flights on the same route, excluding the current one,
-- departing in the future and not cancelled
-- ============================================================

create or replace function public.get_alternative_flights(
  p_booking_id uuid
)
returns json
language plpgsql
security invoker
as $$
declare
  v_booking  public.bookings%rowtype;
  v_flight   public.flights%rowtype;
  v_result   json;
begin
  -- Verify ownership
  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and user_id = auth.uid();

  if not found then
    return '[]'::json;
  end if;

  select * into v_flight
  from public.flights
  where id = v_booking.flight_id;

  select json_agg(
    json_build_object(
      'id',           f.id,
      'flight_no',    f.flight_no,
      'origin',       f.origin,
      'destination',  f.destination,
      'departs_at',   f.departs_at,
      'arrives_at',   f.arrives_at,
      'aircraft_type',f.aircraft_type,
      'status',       f.status,
      'base_price',   f.base_price,
      'price_diff',   f.base_price - v_flight.base_price
    ) order by f.departs_at
  )
  into v_result
  from public.flights f
  where f.origin      = v_flight.origin
    and f.destination = v_flight.destination
    and f.id         != v_flight.id
    and f.status     != 'cancelled'
    and f.departs_at  > now()
  limit 5;

  return coalesce(v_result, '[]'::json);
end;
$$;

-- ============================================================
-- RPC: GET BOOKING BY PNR (for confirmation page)
-- ============================================================

create or replace function public.get_booking_by_pnr(
  p_pnr_code text
)
returns json
language plpgsql
security invoker
as $$
declare
  v_result json;
begin
  select json_build_object(
    'id',          b.id,
    'pnr_code',    b.pnr_code,
    'status',      b.status,
    'total_price', b.total_price,
    'booked_at',   b.booked_at,
    'flight', json_build_object(
      'id',           f.id,
      'flight_no',    f.flight_no,
      'origin',       f.origin,
      'destination',  f.destination,
      'departs_at',   f.departs_at,
      'arrives_at',   f.arrives_at,
      'aircraft_type',f.aircraft_type,
      'status',       f.status,
      'base_price',   f.base_price
    ),
    'seat', json_build_object(
      'id',          s.id,
      'seat_number', s.seat_number,
      'class',       s.class,
      'extra_fee',   s.extra_fee
    ),
    'passengers', (
      select json_agg(json_build_object(
        'id',        p.id,
        'full_name', p.full_name
      ))
      from public.passengers p
      where p.booking_id = b.id
    )
  )
  into v_result
  from public.bookings b
  join public.flights  f on f.id = b.flight_id
  join public.seats    s on s.id = b.seat_id
  where b.pnr_code = p_pnr_code
    and b.user_id  = auth.uid();

  return v_result;
end;
$$;
