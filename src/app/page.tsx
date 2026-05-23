'use client';

import { useRouter } from 'next/navigation';
import { useFlightStore } from '@/lib/stores/flightStore';
import { AIRPORT_NAMES, type SeatClass } from '@/lib/types';
import { PlaneTakeoff, PlaneLanding, Calendar, Users, ArrowLeftRight, ChevronRight } from 'lucide-react';

const AIRPORTS = Object.entries(AIRPORT_NAMES);

const CLASS_OPTIONS: { value: SeatClass; label: string; sub: string }[] = [
  { value: 'economy',  label: 'Economy',  sub: 'Best value'   },
  { value: 'business', label: 'Business', sub: 'Extra comfort' },
  { value: 'first',    label: 'First',    sub: 'Premium'       },
];

const STATS = [
  { value: '8+',     label: 'Routes'         },
  { value: 'Live',   label: 'Seat updates'   },
  { value: 'Instant',label: 'PNR generation' },
];

export default function HomePage() {
  const router = useRouter();
  const { searchQuery, setSearchQuery } = useFlightStore();

  const sameRoute =
    !!searchQuery.origin &&
    !!searchQuery.destination &&
    searchQuery.origin === searchQuery.destination;

  function swap() {
    setSearchQuery({ origin: searchQuery.destination, destination: searchQuery.origin });
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.origin || !searchQuery.destination || !searchQuery.date || sameRoute) return;
    router.push(
      `/search?origin=${searchQuery.origin}&destination=${searchQuery.destination}&date=${searchQuery.date}&passengers=${searchQuery.passengers}&class=${searchQuery.class}`
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background layers */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99,102,241,0.15) 0%, transparent 70%)',
        }}
      />
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.03] pointer-events-none" />

      <div className="relative max-w-3xl mx-auto px-4 pt-16 pb-16 animate-fade-in">

        {/* Hero */}
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium mb-7"
            style={{
              background: 'var(--brand-dim)',
              border: '1px solid var(--brand-border)',
              color: '#a5b4fc',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            Real-time seat availability
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-4 tracking-tight leading-[1.1]">
            Book your flight
            <br />
            <span className="text-gradient">in seconds.</span>
          </h1>
          <p className="text-sm leading-relaxed max-w-sm mx-auto" style={{ color: 'var(--text-tertiary)' }}>
            Live seat maps, instant PNR, and seamless rescheduling — built for travellers who value their time.
          </p>
        </div>

        {/* Cabin class tabs */}
        <div className="flex justify-center gap-2 mb-5">
          {CLASS_OPTIONS.map(({ value, label, sub }) => {
            const active = searchQuery.class === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setSearchQuery({ class: value })}
                className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex flex-col items-center"
                style={{
                  background: active ? 'var(--brand-dim)' : 'var(--bg-surface)',
                  border: `1px solid ${active ? 'var(--brand-border)' : 'var(--border-subtle)'}`,
                  color: active ? '#a5b4fc' : 'var(--text-tertiary)',
                  boxShadow: active ? '0 0 16px rgba(99,102,241,0.15)' : 'none',
                }}
              >
                <span style={{ color: active ? '#e0e7ff' : 'var(--text-secondary)' }}>{label}</span>
                <span className="text-[10px] mt-0.5" style={{ color: active ? '#a5b4fc' : 'var(--text-tertiary)' }}>
                  {sub}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search card */}
        <form
          onSubmit={handleSearch}
          className="card p-6 md:p-7 animate-slide-up"
          style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)' }}
        >
          {/* Origin / Swap / Destination */}
          <div className="flex items-end gap-2 mb-4">
            <div className="flex-1">
              <label className="label">
                <PlaneTakeoff size={11} className="inline mr-1.5" style={{ color: 'var(--brand)' }} />
                From
              </label>
              <select
                className="input"
                value={searchQuery.origin}
                onChange={e => setSearchQuery({ origin: e.target.value })}
                style={sameRoute ? { borderColor: 'rgba(239,68,68,0.5)' } : {}}
                required
              >
                <option value="">Departure city</option>
                {AIRPORTS.map(([code, name]) => (
                  <option key={code} value={code}>{code} — {name}</option>
                ))}
              </select>
            </div>

            {/* Swap */}
            <button
              type="button"
              onClick={swap}
              className="mb-0.5 w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200 shrink-0"
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-tertiary)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--brand-border)';
                (e.currentTarget as HTMLElement).style.color = '#a5b4fc';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
                (e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)';
              }}
              title="Swap"
            >
              <ArrowLeftRight size={14} />
            </button>

            <div className="flex-1">
              <label className="label">
                <PlaneLanding size={11} className="inline mr-1.5" style={{ color: 'var(--brand)' }} />
                To
              </label>
              <select
                className="input"
                value={searchQuery.destination}
                onChange={e => setSearchQuery({ destination: e.target.value })}
                style={sameRoute ? { borderColor: 'rgba(239,68,68,0.5)' } : {}}
                required
              >
                <option value="">Arrival city</option>
                {AIRPORTS.map(([code, name]) => (
                  <option key={code} value={code}>{code} — {name}</option>
                ))}
              </select>
            </div>
          </div>

          {sameRoute && (
            <p className="text-xs mb-3 -mt-1" style={{ color: 'var(--danger)' }}>
              Origin and destination cannot be the same.
            </p>
          )}

          {/* Date + Passengers */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div>
              <label className="label">
                <Calendar size={11} className="inline mr-1.5" style={{ color: 'var(--brand)' }} />
                Date
              </label>
              <input
                type="date"
                className="input"
                min={new Date().toISOString().split('T')[0]}
                value={searchQuery.date}
                onChange={e => setSearchQuery({ date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">
                <Users size={11} className="inline mr-1.5" style={{ color: 'var(--brand)' }} />
                Passengers
              </label>
              <select
                className="input"
                value={searchQuery.passengers}
                onChange={e => setSearchQuery({ passengers: parseInt(e.target.value) })}
              >
                {[1,2,3,4,5,6].map(n => (
                  <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary w-full py-3 text-sm group"
            disabled={sameRoute}
          >
            Search Flights
            <ChevronRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-4 mt-8">
          {STATS.map(({ value, label }) => (
            <div key={label} className="text-center py-3">
              <div className="text-xl font-bold text-gradient">{value}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
