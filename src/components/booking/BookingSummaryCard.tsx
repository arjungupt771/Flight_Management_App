import type { Booking } from '@/lib/types';
import { formatTime, formatDate, formatDuration, formatPrice } from '@/lib/utils';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Plane, Clock } from 'lucide-react';

interface BookingSummaryCardProps {
  booking: Booking;
  compact?: boolean;
}

export function BookingSummaryCard({ booking, compact = false }: BookingSummaryCardProps) {
  const { flight, seat } = booking;

  return (
    <div className="card p-5">
      {/* PNR + Status row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <StatusBadge status={booking.status} />
          {flight && (
            <span className="text-xs font-mono text-slate-500">{flight.flight_no}</span>
          )}
        </div>
        <span className="font-mono text-sm font-bold text-blue-400 bg-blue-950/30 px-2 py-0.5 rounded">
          {booking.pnr_code}
        </span>
      </div>

      {/* Flight route */}
      {flight ? (
        <div className="flex items-center gap-3">
          <div>
            <div className="text-2xl font-bold">{formatTime(flight.departs_at)}</div>
            <div className="text-sm font-semibold">{flight.origin}</div>
            {!compact && (
              <div className="text-xs text-slate-500">{formatDate(flight.departs_at)}</div>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center gap-1">
            {!compact && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Clock size={10} />
                {formatDuration(flight.departs_at, flight.arrives_at)}
              </div>
            )}
            <div className="w-full flex items-center gap-1">
              <div className="flex-1 h-px bg-slate-700" />
              <Plane size={12} className="text-blue-400" />
              <div className="flex-1 h-px bg-slate-700" />
            </div>
          </div>

          <div className="text-right">
            <div className="text-2xl font-bold">{formatTime(flight.arrives_at)}</div>
            <div className="text-sm font-semibold">{flight.destination}</div>
            {!compact && (
              <div className="text-xs text-slate-500">{formatDate(flight.arrives_at)}</div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-slate-500 text-sm">Flight details unavailable</p>
      )}

      {/* Seat + price row */}
      {!compact && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800">
          {seat ? (
            <span className="text-sm text-slate-400">
              Seat <span className="font-mono font-semibold text-slate-200">{seat.seat_number}</span>
              {' · '}
              <span className="capitalize">{seat.class}</span>
            </span>
          ) : (
            <span />
          )}
          <span className="font-bold text-blue-400">{formatPrice(booking.total_price)}</span>
        </div>
      )}
    </div>
  );
}
