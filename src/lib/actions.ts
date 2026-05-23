'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { ReserveSeatResult, CancelBookingResult } from '@/lib/types';

/**
Server Action: Reserve a seat atomically via RPC.
Called from the booking form — keeps RPC logic server-side.
 */
export async function reserveSeatAction(params: {
  flightId: string;
  seatId: string;
  totalPrice: number;
  pnrCode: string;
  passenger: {
    fullName: string;
    passportNo: string;
    nationality: string;
    dob: string;
  };
}): Promise<ReserveSeatResult & { pnr?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: 'Not authenticated' };
  }

  // Call seat-locking RPC
  const { data, error } = await supabase.rpc('reserve_seat', {
    p_flight_id: params.flightId,
    p_seat_id: params.seatId,
    p_user_id: user.id,
    p_total_price: params.totalPrice,
    p_pnr_code: params.pnrCode,
  });

  if (error) return { success: false, error: error.message };

  const result = data as ReserveSeatResult;
  if (!result.success) return result;

  // Insert passenger record server-side
  if (result.booking) {
    await supabase.from('passengers').insert({
      booking_id: result.booking.id,
      full_name: params.passenger.fullName,
      passport_no: params.passenger.passportNo,
      nationality: params.passenger.nationality,
      dob: params.passenger.dob,
    });
  }

  revalidatePath('/my-bookings');
  return { ...result, pnr: params.pnrCode };
}

/** 
Server Action: Cancel a booking atomically via RPC.
 */
export async function cancelBookingAction(bookingId: string): Promise<CancelBookingResult> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Not authenticated' };

  const { data, error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_user_id: user.id,
  });

  if (error) return { success: false, error: error.message };

  revalidatePath('/my-bookings');
  return data as CancelBookingResult;
}

/** Server Action: Reschedule a booking. */
export async function rescheduleBookingAction(params: {
  bookingId: string;
  newFlightId: string;
  oldFlightId: string;
  feeCharged: number;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Not authenticated' };

  // Insert reschedule record
  const { error: rsError } = await supabase.from('reschedules').insert({
    booking_id: params.bookingId,
    old_flight_id: params.oldFlightId,
    new_flight_id: params.newFlightId,
    fee_charged: params.feeCharged,
  });
  if (rsError) return { success: false, error: rsError.message };

  // Update booking
  const { error: bError } = await supabase
    .from('bookings')
    .update({ flight_id: params.newFlightId, status: 'rescheduled' })
    .eq('id', params.bookingId)
    .eq('user_id', user.id);

  if (bError) return { success: false, error: bError.message };

  revalidatePath('/my-bookings');
  return { success: true };
}
