'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, BookOpen, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/lib/stores/userStore';

const NAV_ITEMS = [
  { href: '/',            label: 'Search',   icon: Search },
  { href: '/my-bookings', label: 'Bookings', icon: BookOpen },
  { href: '/auth/login',  label: 'Account',  icon: User, authHref: '/auth/login' },
];

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useUserStore();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-slate-950/90 backdrop-blur-md border-t border-slate-800 safe-bottom">
      <div className="flex items-center justify-around h-16">
        {NAV_ITEMS.map(({ href, label, icon: Icon, authHref }) => {
          const resolvedHref = label === 'Account' && user ? '/my-bookings' : href;
          const isActive =
            resolvedHref === '/'
              ? pathname === '/'
              : pathname.startsWith(resolvedHref);

          return (
            <Link
              key={label}
              href={resolvedHref}
              className={cn(
                'flex flex-col items-center gap-1 px-5 py-2 rounded-xl transition-colors',
                isActive
                  ? 'text-blue-400'
                  : 'text-slate-500 hover:text-slate-300'
              )}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
