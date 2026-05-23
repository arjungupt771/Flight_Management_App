'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/userStore';
import { useFlightStore } from '@/lib/stores/flightStore';
import { Plane, BookOpen, LogOut, LogIn } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname  = usePathname();
  const router    = useRouter();
  const supabase  = createClient();
  const { user, reset: resetUser }     = useUserStore();
  const { reset: resetFlight }         = useFlightStore();
  const [scrolled, setScrolled]        = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    resetUser();
    resetFlight();
    router.push('/');
  }

  const navLinks = [
    { href: '/',            label: 'Search',      icon: Plane },
    { href: '/my-bookings', label: 'My Bookings',  icon: BookOpen },
  ];

  return (
    <nav
      className={cn(
        'sticky top-0 z-40 h-16 transition-all duration-300',
        scrolled
          ? 'border-b backdrop-blur-xl'
          : 'border-b border-transparent backdrop-blur-md'
      )}
      style={{
        background: scrolled
          ? 'rgba(12,12,15,0.92)'
          : 'rgba(12,12,15,0.70)',
        borderColor: scrolled ? 'rgba(255,255,255,0.08)' : 'transparent',
      }}
    >
      <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-105"
            style={{ background: 'linear-gradient(135deg,#6366f1,#7c3aed)' }}
          >
            <Plane size={15} className="text-white" />
          </div>
          <span className="font-bold text-base text-gradient tracking-tight">FlightApp</span>
        </Link>

        {/* Nav links */}
        <div className="hidden sm:flex items-center gap-1 relative">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                  active
                    ? 'text-white'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]'
                )}
                style={active ? { background: 'var(--brand-dim)' } : {}}
              >
                <Icon size={14} />
                {label}
                {active && (
                  <span
                    className="absolute bottom-0 left-3 right-3 h-px rounded-full"
                    style={{ background: 'var(--brand)' }}
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Auth */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
                style={{ background: 'var(--bg-elevated)', color: 'var(--text-tertiary)' }}
              >
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#7c3aed)' }}
                >
                  {user.email?.[0].toUpperCase()}
                </div>
                <span className="max-w-[120px] truncate">{user.email}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-all duration-200"
                style={{ color: 'var(--text-tertiary)' }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                  (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-tertiary)';
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          ) : (
            <Link href="/auth/login" className="btn-primary text-sm py-1.5 px-4">
              <LogIn size={14} />
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
