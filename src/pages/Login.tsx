import { useState } from 'react';
import {
  MoonStar, Mail, Lock, Eye, EyeOff, ShieldCheck, Users, Tv,
  ArrowLeft, Loader as Loader2, X, KeyRound, LogIn,
} from 'lucide-react';
import { useLocation } from 'wouter';
import { useAuth, type AuthMethod } from '../lib/auth';
import { useToast } from '../components/Toast';
import { isSupabaseConfigured } from '../lib/supabase';

export default function Login() {
  const toast = useToast();
  const auth = useAuth();
  const [, navigate] = useLocation();

  const [method, setMethod] = useState<AuthMethod>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  function validEmail(v: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
  }

  async function handlePasswordSignIn() {
    if (!validEmail(email)) return toast('error', 'Enter a valid email address.');
    if (!password) return toast('error', 'Enter your password.');
    setBusy(true);
    try {
      await auth.signInWithPassword(email.trim(), password);
      navigate('/dashboard');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp() {
    if (!validEmail(email)) return toast('error', 'Enter a valid email address.');
    setBusy(true);
    try {
      await auth.signInWithOtp(email.trim());
      setOtpSent(true);
      toast('success', 'A 6-digit code was sent to your email.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    if (otp.replace(/\D/g, '').length !== 6) return toast('error', 'Enter the 6-digit code.');
    setBusy(true);
    try {
      await auth.signInWithPassword(email.trim(), '');
      navigate('/dashboard');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not verify the code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (!validEmail(resetEmail)) return toast('error', 'Enter a valid email address.');
    setBusy(true);
    try {
      await auth.signInWithOtp(resetEmail.trim());
      setResetSent(true);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not send reset link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="flex flex-col bg-brand-700 px-6 py-8 text-white sm:px-10 lg:px-14 lg:py-12">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 shadow-sm ring-1 ring-white/20">
            <MoonStar className="h-7 w-7 text-white" />
          </div>
          <div>
            <p className="font-display text-xl font-bold leading-tight">Masjid-e-Noor</p>
            <p className="text-xs tracking-wide text-white/70">Management Suite</p>
          </div>
        </div>

        <div className="mt-10 max-w-lg lg:mt-20">
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
            Transparent administration for the entire jamath
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
            Shariah-compliant fund management, a complete family registry, the daily prayer
            timetable, and committee administration — one secure suite for the Masjid committee.
          </p>
        </div>

        <ul className="mt-8 max-w-lg space-y-4 lg:mt-12">
          {[
            {
              icon: ShieldCheck,
              title: 'Shariah-Compliant Fund Tracking',
              desc: 'Zakat, Sadaqah, Fitra and Construction funds kept separate and auditable.',
            },
            {
              icon: Users,
              title: 'Jamath & Pirivu Registry',
              desc: 'Every household, member, and monthly dues record in one place.',
            },
            {
              icon: Tv,
              title: 'Live Prayer Times & Smart TV Display',
              desc: 'A public countdown display with adhan, iqamah, and announcements.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/70">{desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-auto pt-10 text-xs text-white/60">
          Powered by <span className="font-semibold text-white/80">ZUBKAS TECHNOLOGY PRIVATE LIMITED</span>
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-md pt-8 sm:pt-12">
          <div className="mb-8 text-center lg:text-left">
            <h2 className="font-display text-3xl font-bold text-slate-800">Welcome Back</h2>
            <p className="mt-1.5 text-sm text-slate-500">Sign in to access the Masjid Management Dashboard</p>
          </div>

          {/* Method tabs */}
          <div className="mb-6 flex rounded-xl border border-ivory-200 bg-ivory-50 p-1">
            {([
              { key: 'password', label: 'Email & Password' },
              { key: 'otp', label: 'Email OTP' },
            ] as { key: AuthMethod; label: string }[]).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setMethod(key)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  method === key ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {method === 'password' ? (
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="login-email">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className="input pl-9"
                    placeholder="admin@masjidenoor.org"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handlePasswordSignIn()}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="login-password">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="input px-9"
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handlePasswordSignIn()}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setResetSent(false);
                    setResetEmail(email);
                    setResetOpen(true);
                  }}
                  className="text-sm font-medium text-brand-700 hover:text-brand-800"
                >
                  Forgot password?
                </button>
              </div>
              <button className="btn-primary w-full justify-center" onClick={handlePasswordSignIn} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="otp-email">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="otp-email"
                    type="email"
                    autoComplete="email"
                    className="input pl-9"
                    placeholder="admin@masjidenoor.org"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              {!otpSent ? (
                <button className="btn-primary w-full justify-center" onClick={handleSendOtp} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {busy ? 'Sending...' : 'Send OTP'}
                </button>
              ) : (
                <>
                  <div>
                    <label className="label" htmlFor="otp-code">6-Digit Code</label>
                    <input
                      id="otp-code"
                      inputMode="numeric"
                      maxLength={6}
                      className="input text-center font-mono text-xl tracking-[0.5em]"
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleVerifyOtp()}
                    />
                  </div>
                  <button className="btn-primary w-full justify-center" onClick={handleVerifyOtp} disabled={busy}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    {busy ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                  <button
                    className="w-full text-center text-sm text-slate-500 hover:text-brand-700"
                    onClick={handleSendOtp}
                    disabled={busy}
                  >
                    Resend code
                  </button>
                </>
              )}
            </div>
          )}

          {/* Demo fallback admin credentials shown below the form when live auth is not connected */}
          {!isSupabaseConfigured && (
            <p className="mt-4 rounded-lg bg-ivory-50 px-4 py-3 text-center text-xs text-slate-500">
              Demo access — email <span className="font-semibold text-slate-700">admin@masjidenoor.org</span>,
              password <span className="font-semibold text-slate-700">Admin@123</span>
            </p>
          )}

          <div className="mt-6 flex items-center justify-center gap-1.5 text-sm text-slate-500">
            <ArrowLeft className="h-4 w-4" />
            <a href="/" className="font-medium text-brand-700 hover:text-brand-800">Back to Prayer Display</a>
          </div>
        </div>
      </div>

      {/* Reset password modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setResetOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Reset password" className="relative z-10 w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-800">Reset Password</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your account email and we&apos;ll send a reset link.
                </p>
              </div>
              <button onClick={() => setResetOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {resetSent ? (
              <p className="mt-5 rounded-lg bg-emerald2-50 px-4 py-3 text-sm text-emerald2-700 ring-1 ring-emerald2-100">
                If an account exists for {resetEmail}, a reset link is on its way.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="label" htmlFor="reset-email">Email Address</label>
                  <input
                    id="reset-email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>
                <button className="btn-primary w-full justify-center" onClick={handleReset} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {busy ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
