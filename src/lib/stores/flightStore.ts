// src/lib/stores/flightStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Flight, Seat, PassengerForm, SearchQuery, SeatClass } from '@/lib/types';

// STATE

interface FlightState {
  // Search
  searchQuery: SearchQuery;
  // Selection
  selectedFlight: Flight | null;
  selectedSeat: Seat | null;
  // Booking flow
  currentStep: 'search' | 'select-flight' | 'select-seat' | 'passenger-details' | 'confirm';
  // Passenger form — passport_no intentionally excluded via partialize
  passengerForm: PassengerForm;
  // Optimistic seat selection
  optimisticSeatId: string | null;
}

// ACTIONS

interface FlightActions {
  setSearchQuery: (query: Partial<SearchQuery>) => void;
  setSelectedFlight: (flight: Flight | null) => void;
  setSelectedSeat: (seat: Seat | null) => void;
  setCurrentStep: (step: FlightState['currentStep']) => void;
  setPassengerForm: (data: Partial<PassengerForm>) => void;
  selectSeatOptimistic: (seatId: string) => void;
  clearOptimisticSeat: () => void;
  reset: () => void;
}


// DEFAULTS

const defaultSearchQuery: SearchQuery = {
  origin: '',
  destination: '',
  date: '',
  passengers: 1,
  class: 'economy' as SeatClass,
};

const defaultPassengerForm: PassengerForm = {
  full_name: '',
  passport_no: '',
  nationality: '',
  dob: '',
};

const defaultState: FlightState = {
  searchQuery: defaultSearchQuery,
  selectedFlight: null,
  selectedSeat: null,
  currentStep: 'search',
  passengerForm: defaultPassengerForm,
  optimisticSeatId: null,
};


// STORE


export const useFlightStore = create<FlightState & FlightActions>()(
  persist(
    (set) => ({
      ...defaultState,

      setSearchQuery: (query) =>
        set((state) => ({
          searchQuery: { ...state.searchQuery, ...query },
        })),

      setSelectedFlight: (flight) =>
        set({ selectedFlight: flight, selectedSeat: null }),

      setSelectedSeat: (seat) => set({ selectedSeat: seat }),

      setCurrentStep: (step) => set({ currentStep: step }),

      setPassengerForm: (data) =>
        set((state) => ({
          passengerForm: { ...state.passengerForm, ...data },
        })),

      // Optimistic UI — mark seat as selected before Supabase confirms
      selectSeatOptimistic: (seatId) => set({ optimisticSeatId: seatId }),

      clearOptimisticSeat: () => set({ optimisticSeatId: null }),

      reset: () => set(defaultState),
    }),
    {
      name: 'flight-store',
      storage: createJSONStorage(() => localStorage),
      // ⚠️ SECURITY: exclude passport numbers and sensitive booking state
      partialize: (state) => ({
        searchQuery: state.searchQuery,
        selectedFlight: state.selectedFlight,
        selectedSeat: state.selectedSeat,
        currentStep: state.currentStep,
        // Persist form but strip passport_no
        passengerForm: {
          full_name: state.passengerForm.full_name,
          nationality: state.passengerForm.nationality,
          dob: state.passengerForm.dob,
          // passport_no intentionally omitted
        },
      }),
    }
  )
);
