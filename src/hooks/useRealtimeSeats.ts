// src/hooks/useRealtimeSeats.ts
'use client';

import { useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Seat } from '@/lib/types';

interface UseRealtimeSeatsOptions {
  flightId: string;
  onSeatUpdate: (seat: Seat) => void;
}

/**
Subscribes to real-time seat availability changes for a given flight.
Any seat UPDATE on the `seats` table fires `onSeatUpdate`.
 */
export function useRealtimeSeats({ flightId, onSeatUpdate }: UseRealtimeSeatsOptions) {
  const supabase = createClient();

  const stableOnUpdate = useCallback(onSeatUpdate, []);

  useEffect(() => {
    const channel = supabase
      .channel(`realtime:seats:${flightId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'seats',
          filter: `flight_id=eq.${flightId}`,
        },
        (payload) => {
          stableOnUpdate(payload.new as Seat);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`[Realtime] Subscribed to seats for flight ${flightId}`);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [flightId, supabase, stableOnUpdate]);
}
