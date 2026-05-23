'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/lib/stores/flightStore';
import { useUserStore } from '@/lib/stores/userStore';
import { generatePNR, formatPrice, formatTime, formatDate } from '@/lib/utils';
import type { ReserveSeatResult } from '@/lib/types';
import { Plane, User, Globe, Calendar, AlertCircle, Loader2, Check } from 'lucide-react';

const STEPS = ['Search', 'Select Flight', 'Choose Seat', 'Passenger Details'];

function Stepper({ current }: { current: number }) {
  return (
    <div className="flex items-center mb-8">
      {STEPS.map((label, i) => {
        const done   = i < current;
        const active = i === current;
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                style={{
                  background: done ? 'var(--success)' : active ? 'var(--brand)' : 'var(--bg-elevated)',
                  border: `1.5px solid ${done ? 'var(--success)' : active ? 'var(--brand)' : 'var(--border-default)'}`,
                  color: done || active ? '#fff' : 'var(--text-tertiary)',
                  boxShadow: active ? '0 0 12px rgba(99,102,241,0.4)' : 'none',
                }}
              >
                {done ? <Check size={12} /> : i + 1}
              </div>
              <div
                className="text-[10px] mt-1 font-medium whitespace-nowrap hidden sm:block"
                style={{ color: active ? 'var(--text-primary)' : done ? 'var(--success)' : 'var(--text-tertiary)' }}
              >
                {label}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className="flex-1 h-px mx-2 transition-all duration-500"
                style={{ background: done ? 'var(--success)' : 'var(--border-subtle)' }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function BookingPage() {
  const router  = useRouter();
  const supabase = createClient();
  const {
    selectedFlight, selectedSeat, passengerForm, searchQuery,
    setPassengerForm, setCurrentStep, clearOptimisticSeat,
  } = useFlightStore();
  const { user, addCachedBooking } = useUserStore();

  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [pnoLen, setPnoLen]     = useState(passengerForm.passport_no?.length ?? 0);
  const pnoValid = /^[A-Z0-9]{6,9}$/.test(passengerForm.passport_no ?? '');

  if (!selectedFlight || !selectedSeat) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="mb-4" style={{ color:'var(--text-tertiary)' }}>No flight or seat selected.</p>
        <button onClick={() => router.push('/')} className="btn-primary">Start New Search</button>
      </div>
    );
  }

  const totalPrice =
    selectedFlight.base_price *
    (searchQuery.class === 'first' ? 4 : searchQuery.class === 'business' ? 2.2 : 1) +
    selectedSeat.extra_fee;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { router.push('/auth/login?redirectTo=/booking'); return; }
    setLoading(true); setError(null);
    try {
      const pnr = generatePNR();
      const { data, error: rpcError } = await supabase.rpc('reserve_seat', {
        p_flight_id:   selectedFlight!.id,
        p_seat_id:     selectedSeat!.id,
        p_user_id:     user.id,
        p_total_price: totalPrice,
        p_pnr_code:    pnr,
      });
      if (rpcError) throw new Error(rpcError.message);
      const result = data as ReserveSeatResult;
      if (!result.success) throw new Error(result.error ?? 'Booking failed');

      if (result.booking) {
        await supabase.from('passengers').insert({
          booking_id:   result.booking.id,
          full_name:    passengerForm.full_name,
          passport_no:  passengerForm.passport_no,
          nationality:  passengerForm.nationality,
          dob:          passengerForm.dob,
        });
        addCachedBooking({ ...result.booking, flight: selectedFlight!, seat: selectedSeat! });
      }
      clearOptimisticSeat();
      setCurrentStep('confirm');
      router.push(`/booking/confirm?pnr=${pnr}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      clearOptimisticSeat();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 animate-fade-in">
      <Stepper current={3} />

      <h1 className="text-2xl font-bold mb-1 tracking-tight">Passenger Details</h1>
      <p className="text-sm mb-6" style={{ color:'var(--text-tertiary)' }}>
        Enter details as they appear on the travel document
      </p>

      {/* Flight summary */}
      <div
        className="card p-4 mb-6 flex items-center gap-4"
        style={{ background:'var(--brand-dim)', borderColor:'var(--brand-border)' }}
      >
        <div
          className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg shrink-0"
          style={{ background:'var(--bg-surface)', color:'#a5b4fc', border:'1px solid var(--brand-border)' }}
        >
          <Plane size={11} />{selectedFlight.flight_no}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm">{selectedFlight.origin} → {selectedFlight.destination}</div>
          <div className="text-xs mt-0.5" style={{ color:'var(--text-tertiary)' }}>
            {formatDate(selectedFlight.departs_at)} · {formatTime(selectedFlight.departs_at)}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] mb-0.5" style={{ color:'var(--text-tertiary)' }}>
            Seat {selectedSeat.seat_number} · <span className="capitalize">{selectedSeat.class}</span>
          </div>
          <div className="font-bold text-sm" style={{ color:'#a5b4fc' }}>{formatPrice(totalPrice)}</div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-5 animate-slide-up">

        {/* Full name */}
        <div>
          <label className="label">
            <User size={10} className="inline mr-1.5" style={{ color:'var(--brand)' }} />
            Full Name (as on passport)
          </label>
          <input
            type="text" className="input" placeholder="John Doe"
            value={passengerForm.full_name}
            onChange={e => setPassengerForm({ full_name: e.target.value })}
            required
          />
        </div>

        {/* Passport */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">
              🛂 Passport Number
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] tabular-nums" style={{ color: pnoLen >= 6 ? 'var(--success)' : 'var(--text-tertiary)' }}>
                {pnoLen}/9
              </span>
              {pnoValid && <Check size={12} style={{ color:'var(--success)' }} />}
            </div>
          </div>
          <input
            type="text" className="input font-mono" placeholder="A1234567"
            value={passengerForm.passport_no}
            onChange={e => {
              const v = e.target.value.toUpperCase();
              setPassengerForm({ passport_no: v });
              setPnoLen(v.length);
            }}
            required maxLength={9}
            pattern="[A-Z0-9]{6,9}"
            title="6–9 uppercase letters and numbers"
          />
        </div>

        {/* Nationality + DOB */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">
              <Globe size={10} className="inline mr-1.5" style={{ color:'var(--brand)' }} />
              Nationality
            </label>
            <input
              type="text" className="input" placeholder="Indian"
              value={passengerForm.nationality}
              onChange={e => setPassengerForm({ nationality: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">
              <Calendar size={10} className="inline mr-1.5" style={{ color:'var(--brand)' }} />
              Date of Birth
            </label>
            <input
              type="date" className="input"
              max={new Date().toISOString().split('T')[0]}
              value={passengerForm.dob}
              onChange={e => setPassengerForm({ dob: e.target.value })}
              required
            />
          </div>
        </div>

        {error && (
          <div
            className="flex items-start gap-2.5 p-3.5 rounded-xl text-sm"
            style={{ background:'var(--danger-dim)', border:'1px solid rgba(239,68,68,0.2)', color:'#fca5a5' }}
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {!user && (
          <div
            className="flex items-center gap-2 p-3.5 rounded-xl text-sm"
            style={{ background:'var(--warn-dim)', border:'1px solid rgba(245,158,11,0.2)', color:'#fcd34d' }}
          >
            <AlertCircle size={15} />
            You must be signed in to complete booking.
          </div>
        )}

        {/* Price breakdown */}
        <div
          className="rounded-xl p-4 space-y-2 text-sm"
          style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)' }}
        >
          <div className="flex justify-between" style={{ color:'var(--text-secondary)' }}>
            <span>Base fare</span>
            <span>{formatPrice(selectedFlight.base_price)}</span>
          </div>
          {selectedSeat.extra_fee > 0 && (
            <div className="flex justify-between" style={{ color:'var(--text-secondary)' }}>
              <span>Seat fee ({selectedSeat.seat_number})</span>
              <span>{formatPrice(selectedSeat.extra_fee)}</span>
            </div>
          )}
          <div
            className="flex justify-between font-semibold pt-2"
            style={{ borderTop:'1px solid var(--border-subtle)', color:'var(--text-primary)' }}
          >
            <span>Total</span>
            <span style={{ color:'#a5b4fc' }}>{formatPrice(totalPrice)}</span>
          </div>
        </div>

        <button type="submit" className="btn-primary w-full py-3" disabled={loading || !user}>
          {loading
            ? <><Loader2 size={15} className="animate-spin" /> Confirming…</>
            : `Confirm & Pay ${formatPrice(totalPrice)}`
          }
        </button>
      </form>
    </div>
  );
}
