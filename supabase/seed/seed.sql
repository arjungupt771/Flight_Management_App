-- ============================================================
-- SEED DATA — 8 flights across 4 routes, full seat maps
-- Uses fixed future dates so flights are always searchable.
-- Re-run anytime; deletes existing seed data first.
-- ============================================================
-- Test credentials:
--   Email: testuser@flightapp.com
--   Password: TestUser@123
-- ============================================================

-- Clear existing data
delete from public.reschedules;
delete from public.passengers;
delete from public.bookings;
delete from public.seats;
delete from public.flights;

-- ============================================================
-- FLIGHTS
-- Dates are fixed absolute timestamps so they don't drift.
-- Adjust the dates if they are in the past when you run this.
-- Routes: DEL→BOM, BOM→DEL, DEL→BLR, BOM→GOI
-- ============================================================

insert into public.flights
  (id, flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
values
  -- Route 1: DEL → BOM  (2 flights)
  ('f1000000-0000-0000-0000-000000000001',
   'FA101', 'DEL', 'BOM',
   '2026-05-31 01:30:00+00',   -- 07:00 IST
   '2026-05-31 04:00:00+00',   -- 09:30 IST
   'Airbus A320', 'scheduled', 4500.00),

  ('f1000000-0000-0000-0000-000000000002',
   'FA102', 'DEL', 'BOM',
   '2026-06-01 08:30:00+00',   -- 14:00 IST
   '2026-06-01 11:00:00+00',   -- 16:30 IST
   'Boeing 737', 'scheduled', 3800.00),

  -- Route 2: BOM → DEL  (2 flights)
  ('f1000000-0000-0000-0000-000000000003',
   'FA201', 'BOM', 'DEL',
   '2026-05-31 05:00:00+00',   -- 10:30 IST
   '2026-05-31 07:30:00+00',   -- 13:00 IST
   'Airbus A320', 'scheduled', 4200.00),

  ('f1000000-0000-0000-0000-000000000004',
   'FA202', 'BOM', 'DEL',
   '2026-06-02 03:30:00+00',   -- 09:00 IST
   '2026-06-02 06:00:00+00',   -- 11:30 IST
   'Boeing 737', 'scheduled', 3600.00),

  -- Route 3: DEL → BLR  (2 flights)
  ('f1000000-0000-0000-0000-000000000005',
   'FA301', 'DEL', 'BLR',
   '2026-06-01 02:00:00+00',   -- 07:30 IST
   '2026-06-01 04:45:00+00',   -- 10:15 IST
   'Airbus A321', 'scheduled', 5200.00),

  ('f1000000-0000-0000-0000-000000000006',
   'FA302', 'DEL', 'BLR',
   '2026-06-03 10:30:00+00',   -- 16:00 IST
   '2026-06-03 13:15:00+00',   -- 18:45 IST
   'Boeing 737', 'scheduled', 4100.00),

  -- Route 4: BOM → GOI  (2 flights)
  ('f1000000-0000-0000-0000-000000000007',
   'FA401', 'BOM', 'GOI',
   '2026-06-02 04:00:00+00',   -- 09:30 IST
   '2026-06-02 05:15:00+00',   -- 10:45 IST
   'ATR 72', 'scheduled', 2800.00),

  ('f1000000-0000-0000-0000-000000000008',
   'FA402', 'BOM', 'GOI',
   '2026-06-04 06:00:00+00',   -- 11:30 IST
   '2026-06-04 07:15:00+00',   -- 12:45 IST
   'Airbus A320', 'scheduled', 3200.00);

-- ============================================================
-- SEAT MAP GENERATOR
-- First class   : rows 1–2,  cols A-D  (8 seats)
-- Business class: rows 3–6,  cols A-F  (24 seats)
-- Economy       : rows 7–20, cols A-F  (84 seats)
-- ============================================================

do $$
declare
  flight_ids uuid[] := array[
    'f1000000-0000-0000-0000-000000000001'::uuid,
    'f1000000-0000-0000-0000-000000000002'::uuid,
    'f1000000-0000-0000-0000-000000000003'::uuid,
    'f1000000-0000-0000-0000-000000000004'::uuid,
    'f1000000-0000-0000-0000-000000000005'::uuid,
    'f1000000-0000-0000-0000-000000000006'::uuid,
    'f1000000-0000-0000-0000-000000000007'::uuid,
    'f1000000-0000-0000-0000-000000000008'::uuid
  ];
  fid uuid;
  row_num int;
  col_char char;
begin
  foreach fid in array flight_ids loop

    -- First class: rows 1-2, cols A-D (+₹3000 fee)
    for row_num in 1..2 loop
      foreach col_char in array array['A','B','C','D'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (fid, row_num::text || col_char, 'first',
          case when random() > 0.3 then true else false end, 3000.00);
      end loop;
    end loop;

    -- Business class: rows 3-6, cols A-F (+₹1500 fee)
    for row_num in 3..6 loop
      foreach col_char in array array['A','B','C','D','E','F'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (fid, row_num::text || col_char, 'business',
          case when random() > 0.4 then true else false end, 1500.00);
      end loop;
    end loop;

    -- Economy: rows 7-20, cols A-F (no extra fee)
    for row_num in 7..20 loop
      foreach col_char in array array['A','B','C','D','E','F'] loop
        insert into public.seats (flight_id, seat_number, class, is_available, extra_fee)
        values (fid, row_num::text || col_char, 'economy',
          case when random() > 0.5 then true else false end, 0.00);
      end loop;
    end loop;

  end loop;
end;
$$;

-- ============================================================
-- QUICK SEARCH REFERENCE (to use in the app):
--
--  DEL → BOM :  31 May 2026  or  01 Jun 2026
--  BOM → DEL :  31 May 2026  or  02 Jun 2026
--  DEL → BLR :  01 Jun 2026  or  03 Jun 2026
--  BOM → GOI :  02 Jun 2026  or  04 Jun 2026
--
-- Test user:
--   Email:    testuser@flightapp.com
--   Password: TestUser@123
-- ============================================================
