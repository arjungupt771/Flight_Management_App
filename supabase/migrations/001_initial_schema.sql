-- ============================================================
-- FLIGHT MANAGEMENT APP — INITIAL SCHEMA
-- ============================================================

-- EXTENSIONS
create extension if not exists "pgcrypto";

-- ============================================================
-- TABLES
-- ============================================================

create table public.flights (
  id            uuid primary key default gen_random_uuid(),
  flight_no     text not null unique,
  origin        text not null,
  destination   text not null,
  departs_at    timestamptz not null,
  arrives_at    timestamptz not null,
  aircraft_type text not null default 'Boeing 737',
  status        text not null default 'scheduled'
                  check (status in ('scheduled','boarding','departed','landed','cancelled','delayed')),
  base_price    numeric(10,2) not null check (base_price > 0),
  created_at    timestamptz not null default now()
);

create table public.seats (
  id            uuid primary key default gen_random_uuid(),
  flight_id     uuid not null references public.flights(id) on delete cascade,
  seat_number   text not null,
  class         text not null check (class in ('economy','business','first')),
  is_available  boolean not null default true,
  extra_fee     numeric(10,2) not null default 0,
  created_at    timestamptz not null default now(),
  unique (flight_id, seat_number)
);

create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  flight_id     uuid not null references public.flights(id),
  seat_id       uuid not null references public.seats(id),
  status        text not null default 'confirmed'
                  check (status in ('confirmed','rescheduled','cancelled')),
  booked_at     timestamptz not null default now(),
  total_price   numeric(10,2) not null,
  pnr_code      text not null unique default upper(substring(gen_random_uuid()::text, 1, 6)),
  created_at    timestamptz not null default now()
);

create table public.passengers (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references public.bookings(id) on delete cascade,
  full_name     text not null,
  passport_no   text not null,
  nationality   text not null,
  dob           date not null,
  created_at    timestamptz not null default now()
);

create table public.reschedules (
  id              uuid primary key default gen_random_uuid(),
  booking_id      uuid not null references public.bookings(id) on delete cascade,
  old_flight_id   uuid not null references public.flights(id),
  new_flight_id   uuid not null references public.flights(id),
  requested_at    timestamptz not null default now(),
  fee_charged     numeric(10,2) not null default 0
);

-- ============================================================
-- INDEXES
-- ============================================================

create index idx_flights_origin_dest_departs on public.flights(origin, destination, departs_at);
create index idx_seats_flight_id on public.seats(flight_id);
create index idx_seats_flight_available on public.seats(flight_id, is_available);
create index idx_bookings_user_id on public.bookings(user_id);
create index idx_bookings_flight_id on public.bookings(flight_id);
create index idx_passengers_booking_id on public.passengers(booking_id);
create index idx_reschedules_booking_id on public.reschedules(booking_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.flights     enable row level security;
alter table public.seats       enable row level security;
alter table public.bookings    enable row level security;
alter table public.passengers  enable row level security;
alter table public.reschedules enable row level security;

-- Flights: readable by everyone (authenticated or anon for search)
create policy "flights_select_all"
  on public.flights for select
  using (true);

-- Seats: readable by everyone
create policy "seats_select_all"
  on public.seats for select
  using (true);

-- Bookings: users access only their own
create policy "bookings_select_own"
  on public.bookings for select
  using (auth.uid() = user_id);

create policy "bookings_insert_own"
  on public.bookings for insert
  with check (auth.uid() = user_id);

create policy "bookings_update_own"
  on public.bookings for update
  using (auth.uid() = user_id);

-- Passengers: access through their bookings
create policy "passengers_select_own"
  on public.passengers for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = passengers.booking_id
        and b.user_id = auth.uid()
    )
  );

create policy "passengers_insert_own"
  on public.passengers for insert
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = passengers.booking_id
        and b.user_id = auth.uid()
    )
  );

-- Reschedules: access through their bookings
create policy "reschedules_select_own"
  on public.reschedules for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = reschedules.booking_id
        and b.user_id = auth.uid()
    )
  );

create policy "reschedules_insert_own"
  on public.reschedules for insert
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = reschedules.booking_id
        and b.user_id = auth.uid()
    )
  );

-- ============================================================
-- RPC: SEAT LOCK (prevents double-booking race conditions)
-- Uses advisory lock + atomic check-and-update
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
  -- derive a stable advisory lock key from the seat id
  -- replace() strips UUID dashes so the hex cast never sees a '-' character
  v_lock_key := ('x' || substr(replace(p_seat_id::text, '-', ''), 1, 16))::bit(64)::bigint;

  -- acquire session-level advisory lock (blocks concurrent calls for same seat)
  perform pg_advisory_xact_lock(v_lock_key);

  -- re-check seat availability inside the lock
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

  -- mark seat unavailable
  update public.seats
  set is_available = false
  where id = p_seat_id;

  -- create booking
  insert into public.bookings (user_id, flight_id, seat_id, total_price, pnr_code)
  values (p_user_id, p_flight_id, p_seat_id, p_total_price, p_pnr_code)
  returning * into v_booking;

  return json_build_object(
    'success',  true,
    'booking',  row_to_json(v_booking)
  );
end;
$$;

-- ============================================================
-- RPC: CANCEL BOOKING (atomic seat release)
-- ============================================================

create or replace function public.cancel_booking(
  p_booking_id uuid,
  p_user_id    uuid
)
returns json
language plpgsql
security definer
as $$
declare
  v_booking   public.bookings%rowtype;
  v_flight    public.flights%rowtype;
begin
  -- fetch booking with lock
  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and user_id = p_user_id
  for update;

  if not found then
    return json_build_object('success', false, 'error', 'Booking not found');
  end if;

  if v_booking.status = 'cancelled' then
    return json_build_object('success', false, 'error', 'Booking already cancelled');
  end if;

  -- fetch associated flight
  select * into v_flight
  from public.flights
  where id = v_booking.flight_id;

  -- enforce 2-hour cancellation window (DB-level guard — trigger also handles this)
  if v_flight.departs_at - now() < interval '2 hours' then
    return json_build_object('success', false, 'error', 'Cannot cancel within 2 hours of departure');
  end if;

  -- cancel booking
  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id;

  -- free the seat
  update public.seats
  set is_available = true
  where id = v_booking.seat_id;

  return json_build_object('success', true);
end;
$$;

-- ============================================================
-- TRIGGER: BLOCK LATE CANCELLATIONS AT DB LEVEL
-- Secondary enforcement — even if RPC is bypassed
-- ============================================================

create or replace function public.check_cancellation_window()
returns trigger
language plpgsql
as $$
declare
  v_flight public.flights%rowtype;
begin
  -- Only act when status changes TO 'cancelled'
  if NEW.status = 'cancelled' and OLD.status != 'cancelled' then
    select * into v_flight
    from public.flights
    where id = NEW.flight_id;

    if v_flight.departs_at - now() < interval '2 hours' then
      raise exception 'Cancellation not allowed within 2 hours of departure';
    end if;
  end if;

  return NEW;
end;
$$;

create trigger trg_check_cancellation_window
  before update on public.bookings
  for each row
  execute function public.check_cancellation_window();

-- ============================================================
-- ENABLE REALTIME on seats table
-- ============================================================

alter publication supabase_realtime add table public.seats;
