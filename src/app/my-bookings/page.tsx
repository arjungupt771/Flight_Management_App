'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/userStore';
import { useFlightStore } from '@/lib/stores/flightStore';
import type { Booking, Flight, CancelBookingResult } from '@/lib/types';
import { formatTime, formatDate, formatPrice, isWithin2Hours, cn } from '@/lib/utils';
import {
  Plane, Calendar, X, RefreshCw, AlertTriangle, Loader2,
  WifiOff, ChevronDown, ChevronUp, Search
} from 'lucide-react';
import Link from 'next/link';

type FilterTab = 'all' | 'active' | 'cancelled';

export default function MyBookingsPage() {
  const supabase = createClient();
  const { user, cachedBookings, setCachedBookings, updateCachedBooking } = useUserStore();
  const { reset: resetFlightStore } = useFlightStore();

  const [bookings,       setBookings]       = useState<Booking[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [online,         setOnline]         = useState(true);
  const [actionLoading,  setActionLoading]  = useState<string | null>(null);
  const [confirmDialog,  setConfirmDialog]  = useState<{ type:'cancel'|'reschedule'; bookingId:string; newFlightId?:string }|null>(null);
  const [expandedId,     setExpandedId]     = useState<string | null>(null);
  const [altFlights,     setAltFlights]     = useState<Record<string, Flight[]>>({});
  const [filter,         setFilter]         = useState<FilterTab>('all');

  useEffect(() => {
    const on  = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    setOnline(navigator.onLine);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    if (!user) return;
    if (!online) { setBookings(cachedBookings); setLoading(false); return; }
    supabase
      .from('bookings')
      .select('*, flight:flights(*), seat:seats(*), passengers(*), reschedules(*)')
      .eq('user_id', user.id)
      .order('booked_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && data) { setBookings(data as Booking[]); setCachedBookings(data as Booking[]); }
        else setBookings(cachedBookings);
        setLoading(false);
      });
  }, [user, online]);

  async function handleCancel(bookingId: string) {
    setActionLoading(bookingId);
    try {
      const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: bookingId, p_user_id: user!.id });
      if (error) throw new Error(error.message);
      const result = data as CancelBookingResult;
      if (!result.success) throw new Error(result.error);
      setBookings(p => p.map(b => b.id === bookingId ? { ...b, status:'cancelled' } : b));
      updateCachedBooking(bookingId, { status:'cancelled' });
      resetFlightStore();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Cancellation failed');
    } finally { setActionLoading(null); setConfirmDialog(null); }
  }

  async function loadAltFlights(booking: Booking) {
    if (!booking.flight || altFlights[booking.id]) return;
    const { data } = await supabase
      .from('flights').select('*')
      .eq('origin', booking.flight.origin).eq('destination', booking.flight.destination)
      .neq('id', booking.flight_id).neq('status','cancelled')
      .gt('departs_at', new Date().toISOString())
      .order('departs_at', { ascending:true }).limit(5);
    setAltFlights(p => ({ ...p, [booking.id]: data ?? [] }));
  }

  async function handleReschedule(bookingId: string, newFlightId: string) {
    const RESCHEDULE_FEE = 500; // Nominal rescheduling charge in INR
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking?.flight) return;
    setActionLoading(bookingId);
    try {
      const newFlight = altFlights[bookingId]?.find(f => f.id === newFlightId);
      const feeDiff   = newFlight ? Math.max(0, newFlight.base_price - booking.flight.base_price) : 0;
      const totalFee  = RESCHEDULE_FEE + feeDiff; // ₹500 rescheduling fee + price difference
      const { error: r } = await supabase.from('reschedules').insert({
        booking_id: bookingId, old_flight_id: booking.flight_id,
        new_flight_id: newFlightId, fee_charged: totalFee,
      });
      if (r) throw new Error(r.message);
      const { error: b } = await supabase.from('bookings')
        .update({ flight_id: newFlightId, status:'rescheduled' })
        .eq('id', bookingId).eq('user_id', user!.id);
      if (b) throw new Error(b.message);
      setBookings(p => p.map(bk => bk.id === bookingId
        ? { ...bk, status:'rescheduled', flight_id: newFlightId, flight: newFlight } : bk));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Reschedule failed');
    } finally { setActionLoading(null); setConfirmDialog(null); }
  }

  const filteredBookings = bookings.filter(b => {
    if (filter === 'active')    return b.status !== 'cancelled';
    if (filter === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  const counts = {
    all:       bookings.length,
    active:    bookings.filter(b => b.status !== 'cancelled').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length,
  };

  const STATUS_BORDER: Record<string, string> = {
    confirmed:   'var(--success)',
    rescheduled: 'var(--brand)',
    cancelled:   'var(--danger)',
  };

  if (!user) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <p className="mb-4" style={{ color:'var(--text-tertiary)' }}>Please sign in to view your bookings.</p>
      <Link href="/auth/login" className="btn-primary">Sign In</Link>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Bookings</h1>
          <p className="text-sm mt-0.5" style={{ color:'var(--text-tertiary)' }}>
            {counts.all} booking{counts.all !== 1 ? 's' : ''}
          </p>
        </div>
        {!online && (
          <div
            className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
            style={{ background:'var(--warn-dim)', border:'1px solid rgba(245,158,11,0.2)', color:'var(--warn)' }}
          >
            <WifiOff size={12} /> Offline
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['all','active','cancelled'] as FilterTab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all duration-200"
            style={{
              background: filter === tab ? 'var(--brand-dim)' : 'var(--bg-surface)',
              border: `1px solid ${filter === tab ? 'var(--brand-border)' : 'var(--border-subtle)'}`,
              color: filter === tab ? '#a5b4fc' : 'var(--text-tertiary)',
            }}
          >
            {tab}
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-full font-bold"
              style={{
                background: filter === tab ? 'rgba(99,102,241,0.2)' : 'var(--bg-elevated)',
                color: filter === tab ? '#a5b4fc' : 'var(--text-tertiary)',
              }}
            >
              {counts[tab]}
            </span>
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-20">
          <Loader2 size={28} className="animate-spin" style={{ color:'var(--text-tertiary)' }} />
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredBookings.length === 0 && (
        <div className="card p-14 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background:'var(--bg-elevated)' }}
          >
            {filter === 'cancelled'
              ? <X size={22} style={{ color:'var(--text-tertiary)' }} />
              : <Search size={22} style={{ color:'var(--text-tertiary)' }} />
            }
          </div>
          <h2 className="text-lg font-semibold mb-1">
            {filter === 'all' ? 'No bookings yet' : `No ${filter} bookings`}
          </h2>
          <p className="text-sm mb-5" style={{ color:'var(--text-tertiary)' }}>
            {filter === 'all' ? 'Your booked flights will appear here.' : `Switch to "All" to see everything.`}
          </p>
          {filter === 'all' && (
            <Link href="/" className="btn-primary">
              <Plane size={14} /> Search Flights
            </Link>
          )}
        </div>
      )}

      {/* Bookings list */}
      <div className="space-y-3">
        {filteredBookings.map((booking, idx) => {
          const flight    = booking.flight;
          const seat      = booking.seat;
          const isExp     = expandedId === booking.id;
          const within2h  = flight ? isWithin2Hours(flight.departs_at) : false;
          const passenger = booking.passengers?.[0];

          return (
            <div
              key={booking.id}
              className="card overflow-hidden animate-slide-up"
              style={{
                animationDelay: `${idx * 60}ms`,
                borderLeft: `3px solid ${STATUS_BORDER[booking.status] ?? 'var(--border-subtle)'}`,
              }}
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Badges */}
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <span className={cn(
                        'badge',
                        booking.status === 'confirmed'   && 'badge-confirmed',
                        booking.status === 'rescheduled' && 'badge-rescheduled',
                        booking.status === 'cancelled'   && 'badge-cancelled',
                      )}>
                        {booking.status}
                      </span>
                      {flight && (
                        <span className="text-[11px] font-mono" style={{ color:'var(--text-tertiary)' }}>
                          {flight.flight_no}
                        </span>
                      )}
                      <span
                        className="text-[11px] font-mono px-2 py-0.5 rounded"
                        style={{ background:'var(--brand-dim)', color:'#a5b4fc', border:'1px solid var(--brand-border)' }}
                      >
                        {booking.pnr_code}
                      </span>
                    </div>

                    {/* Route */}
                    {flight ? (
                      <div className="flex items-center gap-3 mb-2">
                        <div>
                          <div className="text-xl font-bold tracking-tight">{formatTime(flight.departs_at)}</div>
                          <div className="text-sm font-semibold" style={{ color:'var(--text-secondary)' }}>{flight.origin}</div>
                        </div>
                        <div className="flex-1 flex items-center gap-1">
                          <div className="flex-1 h-px" style={{ background:'var(--border-default)' }} />
                          <Plane size={11} style={{ color:'var(--brand)' }} />
                          <div className="flex-1 h-px" style={{ background:'var(--border-default)' }} />
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold tracking-tight">{formatTime(flight.arrives_at)}</div>
                          <div className="text-sm font-semibold" style={{ color:'var(--text-secondary)' }}>{flight.destination}</div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm mb-2" style={{ color:'var(--text-tertiary)' }}>Flight details unavailable</p>
                    )}

                    {/* Meta */}
                    <div className="flex items-center gap-3 flex-wrap" style={{ color:'var(--text-tertiary)' }}>
                      {flight && (
                        <span className="flex items-center gap-1 text-xs">
                          <Calendar size={10} />{formatDate(flight.departs_at)}
                        </span>
                      )}
                      {seat && (
                        <span className="text-xs">
                          Seat <span style={{ color:'var(--text-secondary)' }}>{seat.seat_number}</span>
                          {' · '}<span className="capitalize">{seat.class}</span>
                        </span>
                      )}
                      <span className="text-xs" style={{ color:'var(--text-secondary)' }}>
                        {formatPrice(booking.total_price)}
                      </span>
                      {passenger && (
                        <span className="text-xs">{passenger.full_name}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {booking.status !== 'cancelled' && (
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => { setExpandedId(isExp ? null : booking.id); if (!isExp) loadAltFlights(booking); }}
                        className="btn-secondary text-xs py-1.5 px-3 gap-1"
                      >
                        <RefreshCw size={11} />
                        Reschedule
                        {isExp ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                      </button>
                      <button
                        onClick={() => setConfirmDialog({ type:'cancel', bookingId:booking.id })}
                        className="btn-danger text-xs py-1.5 px-3"
                        disabled={!!actionLoading || within2h}
                        title={within2h ? 'Cannot cancel within 2 hours of departure' : ''}
                      >
                        <X size={11} /> Cancel
                      </button>
                      {within2h && (
                        <p className="text-[10px] text-center max-w-[90px]" style={{ color:'var(--danger)' }}>
                          &lt;2h window
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Reschedule panel */}
              {isExp && booking.status !== 'cancelled' && (
                <div
                  className="px-5 pb-5 pt-0 animate-slide-up"
                  style={{ borderTop:'1px solid var(--border-subtle)' }}
                >
                  <p className="text-xs font-semibold mt-4 mb-3" style={{ color:'var(--text-secondary)' }}>
                    Alternative flights on same route
                  </p>
                  {!altFlights[booking.id] ? (
                    <div className="flex items-center gap-2 text-xs" style={{ color:'var(--text-tertiary)' }}>
                      <Loader2 size={12} className="animate-spin" /> Loading…
                    </div>
                  ) : altFlights[booking.id].length === 0 ? (
                    <p className="text-xs" style={{ color:'var(--text-tertiary)' }}>No alternatives found.</p>
                  ) : (
                    <div className="space-y-2">
                      {altFlights[booking.id].map(f => {
                        const RESCHEDULE_FEE = 500; // Nominal rescheduling charge
                        const feeDiff = Math.max(0, f.base_price - (booking.flight?.base_price ?? 0));
                        const totalFee = RESCHEDULE_FEE + feeDiff;
                        return (
                          <div
                            key={f.id}
                            className="flex items-center justify-between px-4 py-3 rounded-xl"
                            style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)' }}
                          >
                            <div>
                              <span className="text-xs font-mono mr-2" style={{ color:'#a5b4fc' }}>{f.flight_no}</span>
                              <span className="text-xs" style={{ color:'var(--text-secondary)' }}>{formatTime(f.departs_at)}</span>
                              <span className="text-xs mx-1" style={{ color:'var(--text-tertiary)' }}>·</span>
                              <span className="text-xs" style={{ color:'var(--text-tertiary)' }}>{formatDate(f.departs_at)}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <div className="text-xs font-semibold" style={{ color:'var(--warn)' }}>+{formatPrice(totalFee)}</div>
                                <div className="text-[10px]" style={{ color:'var(--text-tertiary)' }}>₹500 reschedule fee</div>
                              </div>
                              <button
                                onClick={() => setConfirmDialog({ type:'reschedule', bookingId:booking.id, newFlightId:f.id })}
                                className="btn-primary text-xs py-1 px-3"
                                disabled={!!actionLoading}
                              >
                                Select
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirm dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background:'rgba(0,0,0,0.7)', backdropFilter:'blur(8px)' }}>
          <div className="card p-6 max-w-sm w-full shadow-2xl animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{ background:'var(--danger-dim)', border:'1px solid rgba(239,68,68,0.2)' }}
              >
                <AlertTriangle size={16} style={{ color:'var(--danger)' }} />
              </div>
              <div>
                <h3 className="font-bold text-sm">
                  {confirmDialog.type === 'cancel' ? 'Cancel this booking?' : 'Confirm reschedule?'}
                </h3>
                <p className="text-xs mt-0.5" style={{ color:'var(--text-tertiary)' }}>This action cannot be undone.</p>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setConfirmDialog(null)} className="btn-secondary flex-1 justify-center">
                Go back
              </button>
              <button
                onClick={() => {
                  if (confirmDialog.type === 'cancel') handleCancel(confirmDialog.bookingId);
                  else if (confirmDialog.newFlightId) handleReschedule(confirmDialog.bookingId, confirmDialog.newFlightId);
                }}
                className={cn('flex-1 justify-center', confirmDialog.type === 'cancel' ? 'btn-danger' : 'btn-primary')}
                disabled={!!actionLoading}
              >
                {actionLoading ? <Loader2 size={14} className="animate-spin" /> : confirmDialog.type === 'cancel' ? 'Yes, cancel' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
