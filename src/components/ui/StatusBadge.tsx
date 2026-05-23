import { cn } from '@/lib/utils';
import type { BookingStatus, FlightStatus } from '@/lib/types';

interface StatusBadgeProps {
  status: BookingStatus | FlightStatus;
  className?: string;
}

const STATUS_CONFIG: Record<string, { cls: string; label: string }> = {
  // Booking statuses
  confirmed:   { cls: 'badge-confirmed',   label: 'Confirmed' },
  rescheduled: { cls: 'badge-rescheduled', label: 'Rescheduled' },
  cancelled:   { cls: 'badge-cancelled',   label: 'Cancelled' },
  // Flight statuses
  scheduled:   { cls: 'bg-slate-700/50 text-slate-300 ring-1 ring-slate-600/50', label: 'Scheduled' },
  boarding:    { cls: 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30', label: 'Boarding' },
  departed:    { cls: 'bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/30',    label: 'Departed' },
  landed:      { cls: 'bg-slate-700/50 text-slate-400 ring-1 ring-slate-600',    label: 'Landed' },
  delayed:     { cls: 'bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30', label: 'Delayed' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? { cls: 'bg-slate-700 text-slate-300', label: status };
  return (
    <span className={cn('badge', config.cls, className)}>
      {config.label}
    </span>
  );
}
