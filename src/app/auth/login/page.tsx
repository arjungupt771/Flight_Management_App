'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Plane, Mail, Lock, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const redirectTo   = searchParams.get('redirectTo') ?? '/';
  const supabase     = createClient();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [shake,    setShake]    = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } else {
      router.push(redirectTo);
      router.refresh();
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-sm">
        {/* Logo mark */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4"
            style={{ background:'linear-gradient(135deg,#6366f1,#7c3aed)' }}
          >
            <Plane size={20} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight mb-1">Welcome back</h1>
          <p className="text-sm" style={{ color:'var(--text-tertiary)' }}>Sign in to manage your bookings</p>
        </div>

        {/* Test credentials */}
        <div
          className="rounded-xl p-3 mb-4 text-xs"
          style={{ background:'var(--bg-elevated)', border:'1px solid var(--border-subtle)' }}
        >
          <p className="font-semibold mb-1" style={{ color:'var(--text-secondary)' }}>Test account</p>
          <p style={{ color:'var(--text-tertiary)' }}>
            Email: <code className="font-mono" style={{ color:'#a5b4fc' }}>testuser@flightapp.com</code>
          </p>
          <p style={{ color:'var(--text-tertiary)' }}>
            Password: <code className="font-mono" style={{ color:'#a5b4fc' }}>TestUser@123</code>
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className={`card p-6 space-y-4 ${shake ? 'animate-shake' : ''}`}
        >
          <div>
            <label className="label">
              <Mail size={10} className="inline mr-1.5" style={{ color:'var(--brand)' }} />
              Email
            </label>
            <input
              type="email" className="input" placeholder="you@example.com"
              value={email} onChange={e => setEmail(e.target.value)}
              required autoComplete="email"
            />
          </div>

          <div>
            <label className="label">
              <Lock size={10} className="inline mr-1.5" style={{ color:'var(--brand)' }} />
              Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                className="input pr-10" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)}
                required autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                style={{ color:'var(--text-tertiary)' }}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              className="flex items-center gap-2 p-3 rounded-xl text-xs"
              style={{ background:'var(--danger-dim)', border:'1px solid rgba(239,68,68,0.2)', color:'#fca5a5' }}
            >
              <AlertCircle size={13} className="shrink-0" /> {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? <><Loader2 size={14} className="animate-spin" /> Signing in…</> : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs mt-4" style={{ color:'var(--text-tertiary)' }}>
          No account?{' '}
          <Link href="/auth/register" className="font-medium" style={{ color:'#a5b4fc' }}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
