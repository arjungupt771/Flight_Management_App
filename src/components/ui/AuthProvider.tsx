'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useUserStore } from '@/lib/stores/userStore';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { setSession, setUser, reset } = useUserStore();

  useEffect(() => {
    // Hydrate session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (!session) reset();
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase, setSession, setUser, reset]);

  return <>{children}</>;
}
