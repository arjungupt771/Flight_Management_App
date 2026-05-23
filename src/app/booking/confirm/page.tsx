'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/lib/stores/flightStore';
import { formatTime, formatDate, formatPrice, airportLabel } from '@/lib/utils';
import type { Booking } from '@/lib/types';
import { CheckCircle2, Plane, Copy, Check, Home, BookOpen } from 'lucide-react';
import Link from 'next/link';

export default function ConfirmPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const pnr          = searchParams.get('pnr');
  const supabase     = createClient();
  const { selectedFlight, selectedSeat, passengerForm, reset } = useFlightStore();

  const [booking,  setBooking]  = useState<Booking | null>(null);
  const [loading,  setLoading]  = useState(!selectedFlight);
  const [copied,   setCopied]   = useState(false);
  const [mounted,  setMounted]  = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!pnr) { router.push('/'); return; }
    if (selectedFlight) return;
    supabase
      .from('bookings')
      .select('*, flight:flights(*), seat:seats(*), passengers(*)')
      .eq('pnr_code', pnr).single()
      .then(({ data }) => { if (data) setBooking(data as Booking); setLoading(false); });
  }, [pnr, selectedFlight, router, supabase]);

  const flight      = booking?.flight ?? selectedFlight;
  const seat        = booking?.seat   ?? selectedSeat;
  const passenger   = booking?.passengers?.[0] ?? null;
  const displayName = passenger?.full_name ?? passengerForm.full_name;

  function copyPNR() {
    if (!pnr) return;
    navigator.clipboard.writeText(pnr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (loading) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mx-auto" />
    </div>
  );

  if (!flight || !seat) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <p className="mb-4" style={{ color:'var(--text-tertiary)' }}>Booking not found.</p>
      <Link href="/" className="btn-primary">Go Home</Link>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 animate-fade-in">
      {/* Success hero */}
      <div className="text-center mb-8">
        <div
          className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${mounted ? 'animate-bounce-in' : ''}`}
          style={{ background:'var(--success-dim)', border:'1px solid rgba(16,185,129,0.25)' }}
        >
          <CheckCircle2 size={30} style={{ color:'var(--success)' }} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-1">Booking Confirmed</h1>
        <p className="text-sm" style={{ color:'var(--text-tertiary)' }}>
          {displayName ? `Safe travels, ${displayName.split(' ')[0]}!` : 'Your seat is reserved.'}
        </p>
      </div>

      {/* PNR card */}
      <div
        className="rounded-2xl p-6 mb-5 text-center relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(124,58,237,0.08) 100%)',
          border: '1.5px dashed rgba(99,102,241,0.35)',
        }}
      >
        {/* Shimmer overlay */}
        <div
          className="absolute inset-0 animate-shimmer pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(129,140,248,0.06) 50%, transparent 100%)',
            backgroundSize: '400px 100%',
          }}
        />
        <div className="relative z-10">
          <div className="text-[11px] uppercase tracking-widest mb-2" style={{ color:'var(--text-tertiary)' }}>
            Booking Reference
          </div>
          <div
            className="text-5xl font-mono font-bold tracking-[0.15em] mb-3"
            style={{
              background: 'linear-gradient(135deg, #a5b4fc 0%, #c084fc 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            {pnr}
          </div>
          <button
            onClick={copyPNR}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all duration-200"
            style={{
              background: copied ? 'var(--success-dim)' : 'var(--bg-elevated)',
              border: `1px solid ${copied ? 'rgba(16,185,129,0.3)' : 'var(--border-default)'}`,
              color: copied ? 'var(--success)' : 'var(--text-tertiary)',
            }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied!' : 'Copy PNR'}
          </button>
        </div>
      </div>

      {/* Flight details */}
      <div className="card p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <span
            className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg"
            style={{ background:'var(--brand-dim)', color:'#a5b4fc', border:'1px solid var(--brand-border)' }}
          >
            <Plane size={11} />{flight.flight_no}
          </span>
          <span className="text-xs" style={{ color:'var(--text-tertiary)' }}>{flight.aircraft_type}</span>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold tracking-tight">{formatTime(flight.departs_at)}</div>
            <div className="text-sm font-semibold">{flight.origin}</div>
            <div className="text-[11px] mt-0.5" style={{ color:'var(--text-tertiary)' }}>{airportLabel(flight.origin)}</div>
            <div className="text-[11px] mt-1" style={{ color:'var(--text-tertiary)' }}>{formatDate(flight.departs_at)}</div>
          </div>
          <div className="flex items-center justify-center">
            <div className="w-full flex items-center gap-1">
              <div className="flex-1 h-px" style={{ background:'var(--border-default)' }} />
              <Plane size={13} style={{ color:'var(--brand)' }} />
              <div className="flex-1 h-px" style={{ background:'var(--border-default)' }} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight">{formatTime(flight.arrives_at)}</div>
            <div className="text-sm font-semibold">{flight.destination}</div>
            <div className="text-[11px] mt-0.5" style={{ color:'var(--text-tertiary)' }}>{airportLabel(flight.destination)}</div>
            <div className="text-[11px] mt-1" style={{ color:'var(--text-tertiary)' }}>{formatDate(flight.arrives_at)}</div>
          </div>
        </div>
      </div>

      {/* Seat + price + passenger grid */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="card p-4">
          <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color:'var(--text-tertiary)' }}>Seat</div>
          <div className="text-xl font-mono font-bold">{seat.seat_number}</div>
          <div className="text-xs capitalize mt-0.5" style={{ color:'var(--text-tertiary)' }}>{seat.class}</div>
        </div>
        <div className="card p-4">
          <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color:'var(--text-tertiary)' }}>Total Paid</div>
          <div className="text-xl font-bold" style={{ color:'#a5b4fc' }}>
            {formatPrice(booking?.total_price ?? (flight.base_price + seat.extra_fee))}
          </div>
        </div>
        {displayName && (
          <div className="card p-4">
            <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color:'var(--text-tertiary)' }}>Passenger</div>
            <div className="text-sm font-semibold leading-tight">{displayName}</div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Link href="/my-bookings" className="btn-secondary flex-1 justify-center gap-2">
          <BookOpen size={14} /> My Bookings
        </Link>
        <Link href="/" onClick={() => reset()} className="btn-primary flex-1 justify-center gap-2">
          <Home size={14} /> New Search
        </Link>
      </div>
    </div>
  );
}
