'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Plane, Mail, Lock, Loader2, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';

export default function RegisterPage() {
  const supabase = createClient();
  const [email,   setEmail]   = useState('');
  const [password,setPassword]= useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const strength = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 8)              s++;
    if (/[A-Z]/.test(password))           s++;
    if (/[0-9]/.test(password))           s++;
    if (/[^A-Za-z0-9]/.test(password))    s++;
    return s;
  })();
  const strengthColors = ['', 'var(--danger)', 'var(--warn)', '#34d399', 'var(--success)'];
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) { setError(error.message); setLoading(false); }
    else setSuccess(true);
  }

  if (success) return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-sm text-center">
        <div
          className="inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 animate-bounce-in"
          style={{ background:'var(--success-dim)', border:'1px solid rgba(16,185,129,0.25)' }}
        >
          <CheckCircle2 size={26} style={{ color:'var(--success)' }} />
        </div>
        <h1 className="text-xl font-bold mb-2">Check your email</h1>
        <p className="text-sm mb-6" style={{ color:'var(--text-tertiary)' }}>
          Confirmation link sent to <strong style={{ color:'var(--text-secondary)' }}>{email}</strong>
        </p>
        <Link href="/auth/login" className="btn-primary">Back to Sign In</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-12 h-12 rounded-2xl mb-4"
            style={{ background:'linear-gradient(135deg,#6366f1,#7c3aed)' }}
          >
            <Plane size={20} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight mb-1">Create account</h1>
          <p className="text-sm" style={{ color:'var(--text-tertiary)' }}>Start booking flights today</p>
        </div>

        <form onSubmit={handleRegister} className="card p-6 space-y-4">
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
                className="input pr-10" placeholder="At least 8 characters"
                value={password} onChange={e => setPassword(e.target.value)}
                required minLength={8} autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color:'var(--text-tertiary)' }}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {/* Strength bar */}
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4].map(i => (
                    <div
                      key={i}
                      className="flex-1 h-1 rounded-full transition-all duration-300"
                      style={{ background: i <= strength ? strengthColors[strength] : 'var(--border-default)' }}
                    />
                  ))}
                </div>
                <p className="text-[10px]" style={{ color: strengthColors[strength] }}>
                  {strengthLabels[strength]}
                </p>
              </div>
            )}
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
            {loading ? <><Loader2 size={14} className="animate-spin" /> Creating…</> : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs mt-4" style={{ color:'var(--text-tertiary)' }}>
          Already have an account?{' '}
          <Link href="/auth/login" className="font-medium" style={{ color:'#a5b4fc' }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
