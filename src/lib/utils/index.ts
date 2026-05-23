// src/lib/utils/index.ts
import { AIRPORT_NAMES } from '@/lib/types';

// DATE / TIME

export function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDuration(departsAt: string, arrivesAt: string): string {
  const ms = new Date(arrivesAt).getTime() - new Date(departsAt).getTime();
  const totalMins = Math.floor(ms / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${m}m`;
}

export function isWithin2Hours(departsAt: string): boolean {
  const diff = new Date(departsAt).getTime() - Date.now();
  return diff < 2 * 60 * 60 * 1000;
}

// AIRPORT

export function airportLabel(code: string): string {
  return AIRPORT_NAMES[code] ?? code;
}

// PRICE

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}


// PNR

export function generatePNR(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 6 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
}


// SEAT MAP HELPERS

/** Returns seat column letters for a given class layout */
export function getColumnLayout(seatClass: 'first' | 'business' | 'economy') {
  if (seatClass === 'first') return [['A', 'B'], ['C', 'D']]; // 2-2
  return [['A', 'B', 'C'], ['D', 'E', 'F']]; // 3-3
}

export function getRowRange(seatClass: 'first' | 'business' | 'economy') {
  if (seatClass === 'first') return { start: 1, end: 2 };
  if (seatClass === 'business') return { start: 3, end: 6 };
  return { start: 7, end: 20 };
}

// CN (className helper — avoids clsx dependency)

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}
