import { createClient } from '@/lib/supabase/server';
import { FlightCard } from '@/components/flight/FlightCard';
import type { Flight } from '@/lib/types';
import { PlaneTakeoff, PlaneLanding, AlertCircle, Search } from 'lucide-react';
import { airportLabel, formatDate } from '@/lib/utils';
import Link from 'next/link';

interface SearchPageProps {
  searchParams: Promise<{
    origin?: string; destination?: string; date?: string;
    passengers?: string; class?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const { origin='', destination='', date='', passengers='1', class: cabinClass='economy' } = params;

  if (!origin || !destination || !date) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p style={{ color: 'var(--text-tertiary)' }}>Please search from the home page.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const selectedDate = new Date(date);
  const windowStart  = new Date(selectedDate); windowStart.setDate(windowStart.getDate() - 1);
  const windowEnd    = new Date(selectedDate); windowEnd.setDate(windowEnd.getDate() + 2);

  const { data: flights, error } = await supabase
    .from('flights').select('*')
    .eq('origin', origin).eq('destination', destination)
    .neq('status', 'cancelled')
    .gte('departs_at', windowStart.toISOString())
    .lte('departs_at', windowEnd.toISOString())
    .order('departs_at', { ascending: true });

  if (error) console.error('[search]', error);

  const filtered = flights?.filter((f: Flight) => {
    const d = new Date(f.departs_at);
    const utc = d.toISOString().slice(0,10);
    const ist = new Date(d.getTime() + 5.5*3600000).toISOString().slice(0,10);
    return utc === date || ist === date;
  }) ?? [];

  const displayFlights = filtered.length > 0 ? filtered : (flights ?? []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs mb-4 transition-colors text-[color:var(--text-tertiary)] hover:text-[color:var(--text-secondary)]"
        >
          ← Modify search
        </Link>

        <div className="flex items-center gap-2 text-xs mb-2" style={{ color: 'var(--text-tertiary)' }}>
          <PlaneTakeoff size={12} />{origin}
          <span style={{ color: 'var(--border-strong)' }}>→</span>
          <PlaneLanding size={12} />{destination}
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          {formatDate(date + 'T00:00:00')}
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          {passengers} pax
        </div>

        <h1 className="text-2xl font-bold tracking-tight">
          {airportLabel(origin)}
          <span style={{ color: 'var(--text-tertiary)', margin: '0 8px' }}>→</span>
          {airportLabel(destination)}
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>
          {displayFlights.length} flight{displayFlights.length !== 1 ? 's' : ''} available
        </p>
      </div>

      {/* Error */}
      {error && (
        <div
          className="flex flex-col gap-1 p-4 rounded-xl mb-6 text-sm"
          style={{ background: 'var(--danger-dim)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5' }}
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle size={15} /> Failed to load flights
          </div>
          <p className="text-xs pl-5" style={{ color: 'rgba(252,165,165,0.7)' }}>
            {error.message ?? 'Check your Supabase credentials and RLS policies.'}
          </p>
        </div>
      )}

      {/* No results */}
      {!error && displayFlights.length === 0 && (
        <div className="card p-12 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--bg-elevated)' }}
          >
            <Search size={24} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <h2 className="text-lg font-semibold mb-1">No flights found</h2>
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            No flights from <strong style={{ color: 'var(--text-secondary)' }}>{origin}</strong> to{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>{destination}</strong> on {formatDate(date + 'T00:00:00')}.
          </p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-tertiary)' }}>
            Try a different date or check the seed script was run.
          </p>
        </div>
      )}

      {/* Results */}
      <div className="space-y-3">
        {displayFlights.map((flight: Flight, i: number) => (
          <FlightCard key={flight.id} flight={flight} passengers={parseInt(passengers)} cabinClass={cabinClass as 'economy' | 'business' | 'first'} index={i} />
        ))}
      </div>
    </div>
  );
}
