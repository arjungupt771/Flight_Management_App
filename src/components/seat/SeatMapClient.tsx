'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFlightStore } from '@/lib/stores/flightStore';
import type { Flight, Seat, SeatClass } from '@/lib/types';
import { formatPrice, cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

interface SeatMapClientProps {
  flight: Flight;
  initialSeats: Seat[];
  cabinClass: SeatClass;
}

const LAYOUT_COLS = {
  first:    [['A','B'],['C','D']],
  business: [['A','B','C'],['D','E','F']],
  economy:  [['A','B','C'],['D','E','F']],
};

const ROW_RANGES = {
  first:    { start:1,  end:2  },
  business: { start:3,  end:6  },
  economy:  { start:7,  end:20 },
};

const ZONES: { key: SeatClass; label: string; rows: string }[] = [
  { key:'first',    label:'First',    rows:'Rows 1–2'  },
  { key:'business', label:'Business', rows:'Rows 3–6'  },
  { key:'economy',  label:'Economy',  rows:'Rows 7–20' },
];

type SeatStatus = 'available' | 'occupied' | 'selected';

export function SeatMapClient({ flight, initialSeats, cabinClass }: SeatMapClientProps) {
  const router  = useRouter();
  const supabase = createClient();
  const { setSelectedSeat, selectedSeat, selectSeatOptimistic, setCurrentStep } = useFlightStore();

  const [seats, setSeats] = useState<Record<string, Seat>>(() => {
    const m: Record<string,Seat> = {};
    initialSeats.forEach(s => { m[s.seat_number] = s; });
    return m;
  });
  const [activeZone, setActiveZone] = useState<SeatClass>(cabinClass);
  const [tooltip, setTooltip] = useState<{ seat:Seat; x:number; y:number }|null>(null);

  // Realtime
  useEffect(() => {
    const ch = supabase.channel(`seats-${flight.id}`)
      .on('postgres_changes',
        { event:'UPDATE', schema:'public', table:'seats', filter:`flight_id=eq.${flight.id}` },
        payload => {
          const u = payload.new as Seat;
          setSeats(p => ({ ...p, [u.seat_number]: u }));
        }
      ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [flight.id, supabase]);

  function handleSeatClick(seat: Seat) {
    if (!seat.is_available) return;
    if (selectedSeat?.id === seat.id) { setSelectedSeat(null); }
    else { selectSeatOptimistic(seat.id); setSelectedSeat(seat); }
  }

  function getStatus(seat: Seat): SeatStatus {
    if (selectedSeat?.id === seat.id) return 'selected';
    if (!seat.is_available) return 'occupied';
    return 'available';
  }

  // Counts per zone
  function zoneCount(zone: SeatClass) {
    const { start, end } = ROW_RANGES[zone];
    const cols = LAYOUT_COLS[zone].flat();
    let avail = 0, total = 0;
    for (let r = start; r <= end; r++) {
      cols.forEach(c => {
        const s = seats[`${r}${c}`];
        if (s) { total++; if (s.is_available) avail++; }
      });
    }
    return { avail, total };
  }

  const { start, end } = ROW_RANGES[activeZone];
  const cols = LAYOUT_COLS[activeZone];

  // Column labels for W/M/A
  const wmaLeft  = activeZone === 'first' ? ['W','A'] : ['W','M','A'];
  const wmaRight = activeZone === 'first' ? ['A','W'] : ['A','M','W'];

  return (
    <div className="card overflow-hidden">
      {/* Zone tabs */}
      <div className="flex border-b" style={{ borderColor:'var(--border-subtle)' }}>
        {ZONES.map(({ key, label, rows }) => {
          const { avail, total } = zoneCount(key);
          const active = activeZone === key;
          return (
            <button
              key={key}
              onClick={() => setActiveZone(key)}
              className="flex-1 py-3 px-2 text-center transition-all duration-200 relative"
              style={{
                background: active ? 'var(--brand-dim)' : 'transparent',
                borderBottom: active ? '2px solid var(--brand)' : '2px solid transparent',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: active ? '#a5b4fc' : 'var(--text-tertiary)' }}>
                {label}
              </div>
              <div className="text-[10px] mt-0.5" style={{ color: active ? '#818cf8' : 'var(--text-tertiary)' }}>
                {rows} · <span style={{ color: avail < 5 ? 'var(--warn)' : 'var(--success)' }}>{avail}</span>/{total}
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-5">
        {/* Legend + count */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            {([
              { cls:'seat-available', label:'Available' },
              { cls:'seat-selected',  label:'Selected'  },
              { cls:'seat-occupied',  label:'Occupied'  },
            ] as const).map(({ cls, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className={`w-4 h-4 ${cls}`} />
                <span className="text-[11px]" style={{ color:'var(--text-tertiary)' }}>{label}</span>
              </div>
            ))}
          </div>
          <div className="text-[11px]" style={{ color:'var(--text-tertiary)' }}>
            {(() => { const { avail, total } = zoneCount(activeZone); return `${avail} of ${total} available`; })()}
          </div>
        </div>

        {/* Front indicator */}
        <div className="flex justify-center mb-4">
          <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase" style={{ color:'var(--text-tertiary)' }}>
            <span className="w-6 h-px" style={{ background:'var(--border-default)' }} />
            Front of aircraft
            <span className="w-6 h-px" style={{ background:'var(--border-default)' }} />
          </div>
        </div>

        {/* Seat grid */}
        <div className="overflow-x-auto scrollbar-thin pb-2">
          <div className="mx-auto" style={{ maxWidth:440, minWidth:300 }}>

            {/* W/M/A column labels */}
            <div className="flex mb-1 pl-7 pr-7">
              {wmaLeft.map((l,i) => (
                <div key={i} className="flex-1 text-center text-[9px] uppercase tracking-wider" style={{ color:'var(--text-tertiary)' }}>{l}</div>
              ))}
              <div className="w-7" />
              {wmaRight.map((l,i) => (
                <div key={i} className="flex-1 text-center text-[9px] uppercase tracking-wider" style={{ color:'var(--text-tertiary)' }}>{l}</div>
              ))}
            </div>

            {/* Letter headers */}
            <div className="flex mb-2 pl-7 pr-7">
              {cols[0].map(c => (
                <div key={c} className="flex-1 text-center text-[11px] font-mono font-semibold" style={{ color:'var(--text-tertiary)' }}>{c}</div>
              ))}
              <div className="w-7" />
              {cols[1].map(c => (
                <div key={c} className="flex-1 text-center text-[11px] font-mono font-semibold" style={{ color:'var(--text-tertiary)' }}>{c}</div>
              ))}
            </div>

            {/* Seat rows */}
            <div className="space-y-1.5">
              {Array.from({ length: end - start + 1 }, (_, i) => {
                const row = start + i;
                return (
                  <div key={row} className="flex items-center gap-1">
                    <div className="w-6 text-right text-[10px] font-mono shrink-0" style={{ color:'var(--text-tertiary)' }}>{row}</div>

                    {cols[0].map(col => {
                      const seatNo = `${row}${col}`;
                      const seat = seats[seatNo];
                      if (!seat) return <div key={col} className="flex-1 h-8" />;
                      const status = getStatus(seat);
                      return (
                        <button
                          key={col}
                          className={cn('flex-1 h-8 touch-manipulation transition-all duration-100',
                            status === 'available' && 'seat-available',
                            status === 'selected'  && 'seat-selected',
                            status === 'occupied'  && 'seat-occupied',
                          )}
                          disabled={status === 'occupied'}
                          onClick={() => handleSeatClick(seat)}
                          onMouseEnter={e => setTooltip({ seat, x:e.clientX, y:e.clientY })}
                          onMouseLeave={() => setTooltip(null)}
                          aria-label={`${seatNo} ${status}`}
                        />
                      );
                    })}

                    {/* Aisle */}
                    <div className="w-7 flex items-center justify-center">
                      <div className="h-8 w-px" style={{ background:'var(--border-subtle)' }} />
                    </div>

                    {cols[1].map(col => {
                      const seatNo = `${row}${col}`;
                      const seat = seats[seatNo];
                      if (!seat) return <div key={col} className="flex-1 h-8" />;
                      const status = getStatus(seat);
                      return (
                        <button
                          key={col}
                          className={cn('flex-1 h-8 touch-manipulation transition-all duration-100',
                            status === 'available' && 'seat-available',
                            status === 'selected'  && 'seat-selected',
                            status === 'occupied'  && 'seat-occupied',
                          )}
                          disabled={status === 'occupied'}
                          onClick={() => handleSeatClick(seat)}
                          onMouseEnter={e => setTooltip({ seat, x:e.clientX, y:e.clientY })}
                          onMouseLeave={() => setTooltip(null)}
                          aria-label={`${seatNo} ${status}`}
                        />
                      );
                    })}

                    <div className="w-6 text-left text-[10px] font-mono shrink-0" style={{ color:'var(--text-tertiary)' }}>{row}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="fixed z-50 pointer-events-none rounded-xl px-3 py-2.5 text-xs shadow-2xl"
            style={{
              left: tooltip.x + 14,
              top:  tooltip.y - 48,
              background: 'var(--bg-overlay)',
              border: '1px solid var(--border-default)',
            }}
          >
            <div className="font-mono font-bold mb-0.5" style={{ color:'var(--text-primary)' }}>
              Seat {tooltip.seat.seat_number}
            </div>
            <div className="capitalize" style={{ color:'var(--text-tertiary)' }}>{tooltip.seat.class}</div>
            {tooltip.seat.extra_fee > 0 && (
              <div style={{ color:'#a5b4fc' }}>+{formatPrice(tooltip.seat.extra_fee)}</div>
            )}
            <div style={{ color: tooltip.seat.is_available ? 'var(--success)' : 'var(--danger)' }}>
              {tooltip.seat.is_available ? '● Available' : '● Occupied'}
            </div>
          </div>
        )}
      </div>

      {/* Selected seat sticky footer */}
      {selectedSeat && (
        <div
          className="sticky bottom-0 px-5 py-4 flex items-center justify-between animate-slide-up"
          style={{
            background: 'rgba(19,19,24,0.97)',
            borderTop: '1px solid var(--brand-border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div>
            <div className="text-[11px] uppercase tracking-widest mb-0.5" style={{ color:'var(--text-tertiary)' }}>Selected</div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold font-mono">
                {selectedSeat.seat_number}
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-medium capitalize"
                style={{ background:'var(--brand-dim)', color:'#a5b4fc', border:'1px solid var(--brand-border)' }}
              >
                {selectedSeat.class}
              </span>
              {selectedSeat.extra_fee > 0 && (
                <span className="text-xs" style={{ color:'var(--warn)' }}>
                  +{formatPrice(selectedSeat.extra_fee)}
                </span>
              )}
            </div>
          </div>
          <button onClick={() => { setCurrentStep('passenger-details'); router.push('/booking'); }} className="btn-primary gap-2">
            Continue
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
