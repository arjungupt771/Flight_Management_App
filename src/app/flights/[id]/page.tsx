// src/app/flights/[id]/page.tsx
import { createClient } from '@/lib/supabase/server';
import { SeatMapClient } from '@/components/seat/SeatMapClient';
import type { Flight, Seat, SeatClass } from '@/lib/types';
import { notFound } from 'next/navigation';
import { formatTime, formatDate, formatDuration, formatPrice, airportLabel } from '@/lib/utils';
import { Plane, Clock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface FlightPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ class?: string }>;
}

export default async function FlightPage({ params, searchParams }: FlightPageProps) {
  const { id } = await params;
  const { class: cabinClass = 'economy' } = await searchParams;

  const supabase = await createClient();

  const [{ data: flight, error: flightError }, { data: seats, error: seatsError }] =
    await Promise.all([
      supabase.from('flights').select('*').eq('id', id).single(),
      supabase.from('seats').select('*').eq('flight_id', id).order('seat_number'),
    ]);

  if (flightError || !flight) notFound();

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <Link href="/search" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors">
        <ArrowLeft size={14} />
        Back to results
      </Link>

      {/* Flight summary */}
      <div className="card p-6 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="flex items-center gap-1.5 text-sm font-mono text-slate-400 bg-slate-800 rounded-lg px-2.5 py-1">
            <Plane size={12} className="text-blue-400" />
            {flight.flight_no}
          </span>
          <span className="text-sm text-slate-500">{flight.aircraft_type}</span>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <div className="text-3xl font-bold">{formatTime(flight.departs_at)}</div>
            <div className="text-sm font-semibold">{flight.origin}</div>
            <div className="text-xs text-slate-500">{airportLabel(flight.origin)}</div>
            <div className="text-xs text-slate-400 mt-1">{formatDate(flight.departs_at)}</div>
          </div>

          <div className="flex-1 flex flex-col items-center">
            <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
              <Clock size={10} />
              {formatDuration(flight.departs_at, flight.arrives_at)}
            </div>
            <div className="w-full flex items-center gap-2">
              <div className="flex-1 h-px bg-gradient-to-r from-slate-700 to-blue-600" />
              <Plane size={16} className="text-blue-400" />
              <div className="flex-1 h-px bg-gradient-to-r from-blue-600 to-slate-700" />
            </div>
            <div className="text-xs text-slate-600 mt-1">Non-stop</div>
          </div>

          <div className="text-right">
            <div className="text-3xl font-bold">{formatTime(flight.arrives_at)}</div>
            <div className="text-sm font-semibold">{flight.destination}</div>
            <div className="text-xs text-slate-500">{airportLabel(flight.destination)}</div>
            <div className="text-xs text-slate-400 mt-1">{formatDate(flight.arrives_at)}</div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-4 pt-4 flex items-center justify-between">
          <div>
            <span className="text-sm text-slate-400">Base price from </span>
            <span className="text-lg font-bold text-blue-400">{formatPrice(flight.base_price)}</span>
          </div>
          <div className="text-sm text-slate-400 capitalize">
            Showing: <span className="text-slate-200 font-medium">{cabinClass}</span> class
          </div>
        </div>
      </div>

      {/* Seat Map */}
      {seatsError ? (
        <div className="card p-6 text-center text-red-400">
          Failed to load seat map. Please refresh.
        </div>
      ) : (
        <SeatMapClient
          flight={flight as Flight}
          initialSeats={(seats ?? []) as Seat[]}
          cabinClass={cabinClass as SeatClass}
        />
      )}
    </div>
  );
}
