// src/lib/stores/userStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User, Session } from '@supabase/supabase-js';
import type { Booking } from '@/lib/types';


// STATE & ACTIONS

interface UserState {
  session: Session | null;
  user: User | null;
  cachedBookings: Booking[];
}

interface UserActions {
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setCachedBookings: (bookings: Booking[]) => void;
  addCachedBooking: (booking: Booking) => void;
  updateCachedBooking: (id: string, updates: Partial<Booking>) => void;
  reset: () => void;
}

const defaultState: UserState = {
  session: null,
  user: null,
  cachedBookings: [],
};


// STORE


export const useUserStore = create<UserState & UserActions>()(
  persist(
    (set) => ({
      ...defaultState,

      setSession: (session) => set({ session }),

      setUser: (user) => set({ user }),

      setCachedBookings: (bookings) => set({ cachedBookings: bookings }),

      addCachedBooking: (booking) =>
        set((state) => ({
          cachedBookings: [booking, ...state.cachedBookings],
        })),

      updateCachedBooking: (id, updates) =>
        set((state) => ({
          cachedBookings: state.cachedBookings.map((b) =>
            b.id === id ? { ...b, ...updates } : b
          ),
        })),

      reset: () => set(defaultState),
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => localStorage),
      // Persist only session token + cached bookings (for offline My Bookings)
      // Never persist raw user PII beyond what Supabase session already contains
      partialize: (state) => ({
        session: state.session
          ? {
              access_token: state.session.access_token,
              refresh_token: state.session.refresh_token,
              expires_at: state.session.expires_at,
            }
          : null,
        cachedBookings: state.cachedBookings,
      }),
    }
  )
);
