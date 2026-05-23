
// DATABASE TYPES

export type FlightStatus =
  | 'scheduled'
  | 'boarding'
  | 'departed'
  | 'landed'
  | 'cancelled'
  | 'delayed';

export type SeatClass = 'economy' | 'business' | 'first';

export type BookingStatus = 'confirmed' | 'rescheduled' | 'cancelled';

export interface Flight {
  id: string;
  flight_no: string;
  origin: string;
  destination: string;
  departs_at: string;
  arrives_at: string;
  aircraft_type: string;
  status: FlightStatus;
  base_price: number;
  created_at: string;
}

export interface Seat {
  id: string;
  flight_id: string;
  seat_number: string;
  class: SeatClass;
  is_available: boolean;
  extra_fee: number;
  created_at: string;
}

export interface Booking {
  id: string;
  user_id: string;
  flight_id: string;
  seat_id: string;
  status: BookingStatus;
  booked_at: string;
  total_price: number;
  pnr_code: string;
  created_at: string;
  // Joined relations (optional, from query)
  flight?: Flight;
  seat?: Seat;
  passengers?: Passenger[];
  reschedules?: Reschedule[];
}

export interface Passenger {
  id: string;
  booking_id: string;
  full_name: string;
  passport_no: string;
  nationality: string;
  dob: string;
  created_at: string;
}

export interface Reschedule {
  id: string;
  booking_id: string;
  old_flight_id: string;
  new_flight_id: string;
  requested_at: string;
  fee_charged: number;
}


// APP / STORE TYPES

export interface SearchQuery {
  origin: string;
  destination: string;
  date: string; // ISO date string
  passengers: number;
  class: SeatClass;
}

export interface BookingStep {
  step: 'search' | 'select-flight' | 'select-seat' | 'passenger-details' | 'confirm';
}

export interface PassengerForm {
  full_name: string;
  passport_no: string;
  nationality: string;
  dob: string;
}


// RPC RETURN TYPES


export interface ReserveSeatResult {
  success: boolean;
  error?: string;
  booking?: Booking;
}

export interface CancelBookingResult {
  success: boolean;
  error?: string;
}


// UI HELPERS


export interface SeatMapCell {
  seat: Seat | null; // null = aisle gap
  isAisle: boolean;
}

export const AIRPORT_NAMES: Record<string, string> = {
  DEL: 'Delhi (Indira Gandhi)',
  BOM: 'Mumbai (Chhatrapati Shivaji)',
  BLR: 'Bengaluru (Kempegowda)',
  HYD: 'Hyderabad (Rajiv Gandhi)',
  GOI: 'Goa (Manohar International)',
  MAA: 'Chennai (Anna International)',
  CCU: 'Kolkata (Netaji Subhas)',
  AMD: 'Ahmedabad (Sardar Vallabhbhai)',
};

export const CLASS_LABELS: Record<SeatClass, string> = {
  first: 'First Class',
  business: 'Business',
  economy: 'Economy',
};
