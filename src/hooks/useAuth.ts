// src/hooks/useAuth.ts
'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/userStore';
import { useFlightStore } from '@/lib/stores/flightStore';

export function useAuth() {
  const router = useRouter();
  const supabase = createClient();
  const { user, session, reset: resetUser } = useUserStore();
  const { reset: resetFlight } = useFlightStore();

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    resetUser();
    resetFlight();
    router.push('/');
  }, [supabase, resetUser, resetFlight, router]);

  const requireAuth = useCallback(
    (redirectTo = '/') => {
      if (!user) {
        router.push(`/auth/login?redirectTo=${encodeURIComponent(redirectTo)}`);
        return false;
      }
      return true;
    },
    [user, router]
  );

  return {
    user,
    session,
    isAuthenticated: !!user,
    logout,
    requireAuth,
  };
}
