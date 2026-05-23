'use client';

import { useRouter } from 'next/navigation';
import { useFlightStore } from '@/lib/stores/flightStore';
import type { Flight, SeatClass } from '@/lib/types';
import { formatTime, formatDate, formatDuration, formatPrice } from '@/lib/utils';
import { Plane, Clock, ChevronRight } from 'lucide-react';

interface FlightCardProps {
  flight: Flight;
  passengers: number;
  cabinClass: SeatClass;
  index?: number;
}

const CLASS_MULTIPLIERS: Record<SeatClass, number> = {
  economy: 1, business: 2.2, first: 4,
};

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  scheduled: { color: '#34d399', bg: 'rgba(16,185,129,0.1)',  label: 'On time'   },
  boarding:  { color: '#fbbf24', bg: 'rgba(245,158,11,0.1)',  label: 'Boarding'  },
  delayed:   { color: '#fb923c', bg: 'rgba(249,115,22,0.1)',  label: 'Delayed'   },
  departed:  { color: '#a5b4fc', bg: 'rgba(99,102,241,0.1)', label: 'Departed'  },
  landed:    { color: '#9898a8', bg: 'rgba(152,152,168,0.1)', label: 'Landed'   },
  cancelled: { color: '#fca5a5', bg: 'rgba(239,68,68,0.1)',  label: 'Cancelled' },
};

export function FlightCard({ flight, passengers, cabinClass, index = 0 }: FlightCardProps) {
  const router = useRouter();
  const { setSelectedFlight, setCurrentStep, setSearchQuery } = useFlightStore();

  const effectivePrice = flight.base_price * CLASS_MULTIPLIERS[cabinClass];
  const totalPrice     = effectivePrice * passengers;
  const status         = STATUS_CONFIG[flight.status] ?? STATUS_CONFIG.scheduled;
  const duration       = formatDuration(flight.departs_at, flight.arrives_at);

  function handleSelect() {
    setSelectedFlight(flight);
    setCurrentStep('select-seat');
    setSearchQuery({ class: cabinClass, passengers });
    router.push(`/flights/${flight.id}?class=${cabinClass}`);
  }

  return (
    <div
      className="card group cursor-pointer transition-all duration-200 animate-slide-up overflow-hidden"
      style={{
        animationDelay: `${index * 70}ms`,
        borderLeft: '2px solid transparent',
      }}
      onClick={handleSelect}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderLeftColor = 'var(--brand)';
        el.style.background = 'var(--bg-elevated)';
        el.style.boxShadow = '0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.06)';
        el.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderLeftColor = 'transparent';
        el.style.background = 'var(--bg-surface)';
        el.style.boxShadow = 'none';
        el.style.transform = 'translateY(0)';
      }}
    >
      <div className="p-5">
        {/* Top row: flight number + status + price */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span
              className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg"
              style={{ background: 'var(--brand-dim)', color: '#a5b4fc', border: '1px solid var(--brand-border)' }}
            >
              <Plane size={11} />
              {flight.flight_no}
            </span>
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              {flight.aircraft_type}
            </span>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: status.bg, color: status.color }}
            >
              {status.label}
            </span>
          </div>

          {/* Price — right aligned on top */}
          <div className="text-right">
            <div className="text-xl font-bold" style={{ color: '#a5b4fc' }}>
              {formatPrice(effectivePrice)}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>per person</div>
          </div>
        </div>

        {/* Route row */}
        <div className="flex items-center gap-3">
          {/* Depart */}
          <div className="min-w-0">
            <div className="text-2xl font-bold tracking-tight">{formatTime(flight.departs_at)}</div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>{flight.origin}</div>
            <div className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{formatDate(flight.departs_at)}</div>
          </div>

          {/* Duration connector */}
          <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0 px-2">
            <span
              className="flex items-center gap-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full"
              style={{ background: 'var(--bg-elevated)', color: 'var(--text-tertiary)', border: '1px solid var(--border-subtle)' }}
            >
              <Clock size={9} />
              {duration}
            </span>
            <div className="w-full flex items-center gap-1.5">
              <div className="flex-1 h-px" style={{ background: 'var(--border-default)' }} />
              <Plane size={11} style={{ color: 'var(--brand)' }} className="shrink-0" />
              <div className="flex-1 h-px" style={{ background: 'var(--border-default)' }} />
            </div>
            <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>Non-stop</span>
          </div>

          {/* Arrive */}
          <div className="text-right min-w-0">
            <div className="text-2xl font-bold tracking-tight">{formatTime(flight.arrives_at)}</div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>{flight.destination}</div>
            <div className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{formatDate(flight.arrives_at)}</div>
          </div>
        </div>

        {/* Bottom row: total + CTA */}
        <div
          className="flex items-center justify-between mt-4 pt-4"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            {passengers > 1 && (
              <span>Total for {passengers} pax: <span style={{ color: 'var(--text-secondary)' }}>{formatPrice(totalPrice)}</span></span>
            )}
          </div>
          <button
            className="btn-primary text-xs py-2 px-4 gap-1.5 pointer-events-none"
            tabIndex={-1}
          >
            Select seat
            <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
