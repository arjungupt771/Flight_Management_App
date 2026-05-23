# ✈️ FlightApp — Flight Management PWA

A full-stack flight booking application built with **Next.js 14**, **Supabase**, **Zustand**, and **Tailwind CSS**.

## 🚀 Live Demo

> [Deploy to Vercel — see setup steps below]

**Test credentials:**
- Email: `testuser@flightapp.com`
- Password: `TestUser@123`


## 🛠 Tech Stack

| Layer | Technology |

| Framework | Next.js 14 (App Router) |
| Database & Auth | Supabase (PostgreSQL + Auth + Realtime) |
| State Management | Zustand with persist middleware |
| Styling | Tailwind CSS |
| PWA | next-pwa |
| Language | TypeScript |

---

## ⚡ Local Setup

### 1. Clone & install

bash
git clone https://github.com/your-username/flight-management-app.git
cd flight-management-app
npm install


### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Copy your **Project URL** and **anon public key** along with the **secret key** from Settings → API

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in your Supabase credentials in `.env.local`.

### 4. Run migrations

In your Supabase dashboard → SQL Editor, run the files:

```
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_rpc_helpers.sql
supabase/migrations/003_fix_rls_anon.sql
supabase/migrations/hotfix_reserve_seat.sql
```

This creates all tables, RLS policies, RPC functions, and the cancellation trigger.

### 5. Seed the database

In the SQL Editor, run:

```
supabase/seed/seed.sql
```

This inserts 8 flights across 4 routes with full seat maps.

### 6. Create the test user

In Supabase dashboard → Authentication → Users, create:
- Email: `testuser@flightapp.com`
- Password: `TestUser@123`

> **Note:** If email confirmation is enabled in your project, disable it under Auth → Settings → Email for easier local testing.

### 7. Enable Realtime

In Supabase dashboard → Database → Replication, enable the `seats` table for real-time updates.

### 8. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🏗 Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Home / search form
│   ├── search/page.tsx             # Flight results (Server Component)
│   ├── flights/[id]/page.tsx       # Flight detail + seat map
│   ├── booking/
│   │   ├── page.tsx                # Passenger details form
│   │   └── confirm/page.tsx        # Booking confirmation + PNR
│   ├── my-bookings/page.tsx        # Booking management
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   └── offline/page.tsx            # PWA offline fallback
├── components/
│   ├── ui/
│   │   ├── AuthProvider.tsx        # Supabase ↔ Zustand sync
│   │   └── Navbar.tsx
│   ├── flight/
│   │   └── FlightCard.tsx
│   └── seat/
│       └── SeatMapClient.tsx       # Realtime seat grid
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser client
│   │   └── server.ts               # Server Component client
│   ├── stores/
│   │   ├── flightStore.ts          # useFlightStore
│   │   └── userStore.ts            # useUserStore
│   ├── types/index.ts
│   └── utils/index.ts
└── middleware.ts                   # Auth route protection
```

---

## 🧠 Zustand Store Architecture

### `useFlightStore`

Manages the entire booking flow state.

```typescript
{
  searchQuery,        // origin, destination, date, passengers, class
  selectedFlight,     // Flight object chosen from results
  selectedSeat,       // Seat object from the seat map
  currentStep,        // 'search' | 'select-flight' | 'select-seat' | 'passenger-details' | 'confirm'
  passengerForm,      // full_name, nationality, dob (passport_no excluded from persist)
  optimisticSeatId,   // Seat ID marked selected before Supabase confirms
}
```

**Persist strategy (`partialize`):**
- ✅ Persisted: `searchQuery`, `selectedFlight`, `selectedSeat`, `currentStep`, partial `passengerForm`
- ❌ Excluded: `passengerForm.passport_no` (sensitive PII — never written to localStorage)
- ❌ Excluded: `optimisticSeatId` (ephemeral, reset on each load)

**Optimistic seat selection:**
When a user clicks a seat, `selectSeatOptimistic(seatId)` immediately marks it in the store UI before the Supabase RPC confirms. If the RPC fails (seat taken), `clearOptimisticSeat()` reverts.

**Reset:** Called on booking cancellation and logout.

---

### `useUserStore`

Manages auth session and cached bookings for offline access.

```typescript
{
  session,         // Supabase Session (full object in memory, only tokens persisted)
  user,            // Supabase User object
  cachedBookings,  // Booking[] — cached for offline My Bookings page
}
```

**Persist strategy:**
- ✅ Persisted: `session.access_token`, `session.refresh_token`, `session.expires_at`
- ✅ Persisted: `cachedBookings` (for offline reading)
- ❌ Excluded: full `user` object (re-hydrated from session on mount)

---

## 🔒 Database Security Design

### RLS Policies

Every table has Row Level Security enabled. Users can only read/write their own data through these policies:
- `bookings`: `auth.uid() = user_id`
- `passengers`, `reschedules`: via join to `bookings.user_id`
- `flights`, `seats`: publicly readable (required for search)

### Seat Locking RPC (`reserve_seat`)

Prevents double-booking race conditions using PostgreSQL advisory locks:
1. Derives a stable 64-bit lock key from the seat UUID
2. Acquires an exclusive transaction-level advisory lock (`pg_advisory_xact_lock`)
3. Re-checks `is_available` **inside** the lock (prevents TOCTOU)
4. Atomically marks seat unavailable and inserts booking

### Cancellation Trigger

The 2-hour cancellation window is enforced at **two levels**:
1. **RPC level** (`cancel_booking`): returns an error before any DB write
2. **Trigger level** (`trg_check_cancellation_window`): fires on `BEFORE UPDATE` on `bookings`, raises an exception if the DB write is attempted within 2 hours of departure — even if the RPC is bypassed directly

---

## 📱 PWA Setup

### Cache strategies

| Resource | Strategy |
|---|---|
| Flight search API (Supabase) | StaleWhileRevalidate (1h TTL) |
| Next.js static JS/CSS | CacheFirst |
| Google Fonts | CacheFirst (1y TTL) |
| Images | StaleWhileRevalidate |

### Offline behaviour

- My Bookings reads from Zustand localStorage cache — visible without internet
- An offline banner is shown when `navigator.onLine = false`
- The `/offline` page is the PWA fallback document

### Generate PWA icons

```bash
# Using sharp or any icon generator:
npx sharp-cli resize public/icons/icon-512.png --width 192 --output public/icons/icon-192.png
```

Or use [realfavicongenerator.net](https://realfavicongenerator.net) to generate `icon-192.png` and `icon-512.png`.

---

## 🚢 Deploying to Vercel

```bash
npm i -g vercel
vercel
```

Set environment variables in Vercel dashboard → Settings → Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## 🎯 Trade-offs & What I'd Do Differently

### Given more time:

1. **Supabase Edge Functions** — Move `reserve_seat` to an Edge Function for better latency and to keep the anon key truly secure.
2. **Payment integration** — Replace the "Confirm & Pay" button with Razorpay or Stripe.
3. **Multi-passenger booking** — The current schema supports multiple `passengers` per booking; the UI only handles one. Would add a passenger count loop in the booking form.
4. **E2E tests** — Playwright tests covering the search → seat → confirm flow.
5. **Storybook** — Component isolation for the seat map and flight cards.
6. **Accessibility audit** — Full ARIA labels on the seat grid, keyboard navigation for seat selection.
7. **Actual Lighthouse CI** — GitHub Actions step to block PRs below 90 PWA score.

### Known limitations:

- Seat map currently shows one class zone at a time (filtered by the `class` param). A full map view would show all zones simultaneously with clear visual separation.
- The seed uses `random()` for seat availability, so every fresh seed produces a different availability layout.

---

## 📸 Lighthouse PWA Screenshot

> <img width="1876" height="982" alt="image" src="https://github.com/user-attachments/assets/fa9e5232-c462-4c48-81f8-62a84f271e8d" />
> <img width="1890" height="1000" alt="image" src="https://github.com/user-attachments/assets/7204ade2-52c2-4a7d-8556-9141177f0933" />
> <img width="1919" height="987" alt="image" src="https://github.com/user-attachments/assets/98077b71-eae8-4db5-9e51-98753bceac35" />



