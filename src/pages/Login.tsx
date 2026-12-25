import { useEffect, useRef, useState } from 'react';
import {
  MoonStar, Mail, ShieldCheck, Eye, EyeOff, Users, Tv, ArrowLeft,
  Loader as Loader2, KeyRound, LogIn, Delete, CheckCircle2,
} from 'lucide-react';
import { useLocation } from 'wouter';
import { useAuth } from '../lib/auth';
import { hasPin } from '../lib/pinAuth';
import { useToast } from '../components/Toast';

type Step = 'pin' | 'email' | 'otp' | 'newPin';

export default function Login() {
  const toast = useToast();
  const auth = useAuth();
  const [, navigate] = useLocation();

  const [step, setStep] = useState<Step>('pin');
  const [busy, setBusy] = useState(false);

  // PIN sign-in state
  const [pin, setPin] = useState<string[]>(Array(6).fill(''));
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const pinConfigured = hasPin();

  // Forgot PIN flow state
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const [newPin, setNewPin] = useState<string[]>(Array(6).fill(''));
  const [confirmPin, setConfirmPin] = useState<string[]>(Array(6).fill(''));
  const [showNewPin, setShowNewPin] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const newPinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const confirmPinRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const target =
      step === 'pin' ? pinRefs : step === 'email' ? otpRefs : step === 'otp' ? otpRefs : newPinRefs;
    target.current![0]?.focus();
  }, [step]);

  function validEmail(v: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
  }

  function setDigit(
    refs: React.RefObject<(HTMLInputElement | null)[]>,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    clearError: () => void,
  ) {
    return (index: number, value: string) => {
      const digits = value.replace(/\D/g, '');
      clearError();
      setter((prev) => {
        const next = [...prev];
        if (!digits) return next;
        for (let i = 0; i < digits.length && index + i < 6; i++) next[index + i] = digits[i];
        refs.current![Math.min(index + digits.length, 5)]?.focus();
        return next;
      });
    };
  }

  function makeDigitKeyDown(
    refs: React.RefObject<(HTMLInputElement | null)[]>,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    clearError: () => void,
  ) {
    return (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        clearError();
        setter((prev) => {
          const next = [...prev];
          if (next[index]) {
            next[index] = '';
          } else if (index > 0) {
            next[index - 1] = '';
            refs.current![index - 1]?.focus();
          }
          return next;
        });
      } else if (e.key === 'ArrowLeft' && index > 0) {
        e.preventDefault();
        refs.current![index - 1]?.focus();
      } else if (e.key === 'ArrowRight' && index < 5) {
        e.preventDefault();
        refs.current![index + 1]?.focus();
      }
    };
  }

  const setPinDigit = setDigit(pinRefs, setPin, () => setPinError(null));
  const setOtpDigit = setDigit(otpRefs, setOtp, () => setOtpError(null));
  const setNewPinDigit = setDigit(newPinRefs, setNewPin, () => {});
  const setConfirmPinDigit = setDigit(confirmPinRefs, setConfirmPin, () => {});
  const pinKeyDown = makeDigitKeyDown(pinRefs, setPin, () => setPinError(null));
  const otpKeyDown = makeDigitKeyDown(otpRefs, setOtp, () => setOtpError(null));
  const newPinKeyDown = makeDigitKeyDown(newPinRefs, setNewPin, () => {});
  const confirmPinKeyDown = makeDigitKeyDown(confirmPinRefs, setConfirmPin, () => {});

  function makePasteHandler(
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.RefObject<(HTMLInputElement | null)[]>,
    clearError?: () => void,
  ) {
    return (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
      if (!digits) return;
      clearError?.();
      setter((prev) => {
        const next = [...prev];
        for (let i = 0; i < digits.length; i++) next[index + i] = digits[i];
        return next;
      });
      refs.current![Math.min(index + digits.length, 5)]?.focus();
    };
  }

  const pinPaste = makePasteHandler(setPin, pinRefs, () => setPinError(null));
  const otpPaste = makePasteHandler(setOtp, otpRefs, () => setOtpError(null));
  const newPinPaste = makePasteHandler(setNewPin, newPinRefs);
  const confirmPinPaste = makePasteHandler(setConfirmPin, confirmPinRefs);

  function resetPinBoxes() {
    setPin(Array(6).fill(''));
    pinRefs.current[0]?.focus();
  }

  async function handlePinSignIn() {
    const entered = pin.join('');
    if (entered.length !== 6) return setPinError('Enter all 6 digits.');
    if (!pinConfigured) {
      setPinError('No PIN configured yet. Use Forgot PIN below to set one with your admin email.');
      return;
    }
    setBusy(true);
    try {
      await auth.signInWithPin(entered);
      navigate(auth.homePath());
    } catch (e) {
      setPinError(e instanceof Error ? e.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp() {
    if (!validEmail(email)) return toast('error', 'Enter a valid email address.');
    setBusy(true);
    setOtpError(null);
    try {
      const code = await auth.sendLoginOtp(email.trim());
      setDemoCode(code);
      setOtp(Array(6).fill(''));
      setStep('otp');
      toast('success', code ? 'Demo code generated below.' : 'A 6-digit code was sent to your email.');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    const code = otp.join('');
    if (code.length !== 6) return setOtpError('Enter the 6-digit code.');
    setBusy(true);
    setOtpError(null);
    try {
      await auth.verifyLoginOtp(email.trim(), code);
      setOtpVerified(true);
      setNewPin(Array(6).fill(''));
      setConfirmPin(Array(6).fill(''));
      setStep('newPin');
    } catch (e) {
      setOtpError(e instanceof Error ? e.message : 'Could not verify the code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveNewPin() {
    const pinStr = newPin.join('');
    const confirmStr = confirmPin.join('');
    if (pinStr.length !== 6 || confirmStr.length !== 6) {
      return toast('error', 'Both PIN fields must be exactly 6 digits.');
    }
    if (pinStr !== confirmStr) return toast('error', 'PINs do not match. Please re-enter them.');
    setBusy(true);
    try {
      await auth.completePinReset(pinStr);
      toast('success', 'New PIN saved. You are signed in.');
      navigate(auth.homePath());
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Could not save the new PIN.');
    } finally {
      setBusy(false);
    }
  }

  function renderBoxes(
    values: string[],
    refs: React.RefObject<(HTMLInputElement | null)[]>,
    onDigit: (i: number, v: string) => void,
    onKeyDown: (i: number, e: React.KeyboardEvent<HTMLInputElement>) => void,
    onPaste: (i: number, e: React.ClipboardEvent<HTMLInputElement>) => void,
    masked: boolean,
    tone: 'brand' | 'red',
  ) {
    return (
      <div className="flex justify-center gap-2">
        {values.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { refs.current![i] = el; }}
            type={masked ? 'password' : 'text'}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label={`Digit ${i + 1}`}
            maxLength={i === 0 ? 6 : 1}
            className={`h-14 w-11 rounded-xl border-2 text-center font-mono text-2xl font-bold outline-none transition-colors sm:w-12 ${
              tone === 'red'
                ? 'border-red-300 bg-red-50 text-red-700'
                : digit
                  ? 'border-brand-700 bg-brand-50 text-brand-800'
                  : 'border-ivory-200 bg-white text-slate-700 focus:border-brand-700 focus:ring-2 focus:ring-brand-700/20'
            }`}
            value={digit}
            onChange={(e) => onDigit(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={(e) => onPaste(i, e)}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
    );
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
              title: 'Jamath & Chanda Registry',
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

          {step === 'pin' && (
            <div className="space-y-4">
              {pinError && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-600 ring-1 ring-red-200">
                  {pinError}
                </div>
              )}
              <div>
                <div className="flex items-center justify-between">
                  <label className="label">6-Digit PIN</label>
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPin ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="mt-1.5">
                  {renderBoxes(pin, pinRefs, setPinDigit, pinKeyDown, pinPaste, !showPin, pinError ? 'red' : 'brand')}
                </div>
              </div>
              <button className="btn-primary w-full justify-center" onClick={handlePinSignIn} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {busy ? 'Checking PIN...' : 'Sign In'}
              </button>
              {pinConfigured && (
                <button
                  className="flex w-full items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-brand-700"
                  onClick={resetPinBoxes}
                >
                  <Delete className="h-4 w-4" />
                  Clear entered PIN
                </button>
              )}
              <div className="pt-2 text-center">
                <button
                  className="text-sm font-medium text-brand-700 hover:text-brand-800"
                  onClick={() => setStep('email')}
                >
                  Forgot PIN?
                </button>
              </div>
            </div>
          )}

          {step === 'email' && (
            <div className="space-y-4">
              {demoCode && (
                <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800 ring-1 ring-blue-200">
                  Demo mode: your verification code is{' '}
                  <span className="font-mono text-base font-bold">{demoCode}</span>. Connect live
                  email to receive codes by email instead.
                </div>
              )}
              <div>
                <label className="label" htmlFor="reset-email">Admin Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    className="input pl-9"
                    placeholder="Enter your admin email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                  />
                </div>
              </div>
              <button className="btn-primary w-full justify-center" onClick={handleSendOtp} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {busy ? 'Sending...' : 'Send OTP'}
              </button>
              <button
                className="w-full text-center text-sm text-slate-500 hover:text-brand-700"
                onClick={() => {
                  setDemoCode(null);
                  setOtpError(null);
                  setStep('pin');
                }}
                disabled={busy}
              >
                Back to PIN sign in
              </button>
            </div>
          )}

          {step === 'otp' && (
            <div className="space-y-4">
              {otpError && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-600 ring-1 ring-red-200">
                  {otpError}
                </div>
              )}
              <div>
                <label className="label">6-Digit Verification Code</label>
                <p className="mb-2 text-xs text-slate-400">
                  Sent to <span className="font-medium text-slate-600">{email}</span>
                </p>
                {renderBoxes(otp, otpRefs, setOtpDigit, otpKeyDown, otpPaste, false, otpError ? 'red' : 'brand')}
              </div>
              <button className="btn-primary w-full justify-center" onClick={handleVerifyOtp} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {busy ? 'Verifying...' : 'Verify OTP'}
              </button>
              <button
                className="w-full text-center text-sm text-slate-500 hover:text-brand-700"
                onClick={handleSendOtp}
                disabled={busy}
              >
                Resend OTP
              </button>
            </div>
          )}

          {step === 'newPin' && otpVerified && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="label">New 6-Digit PIN</label>
                  <button
                    type="button"
                    onClick={() => setShowNewPin((s) => !s)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    {showNewPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showNewPin ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="mt-1.5">
                  {renderBoxes(newPin, newPinRefs, setNewPinDigit, newPinKeyDown, newPinPaste, !showNewPin, 'brand')}
                </div>
              </div>
              <div>
                <label className="label">Confirm 6-Digit PIN</label>
                <div className="mt-1.5">
                  {renderBoxes(confirmPin, confirmPinRefs, setConfirmPinDigit, confirmPinKeyDown, confirmPinPaste, !showNewPin, 'brand')}
                </div>
              </div>
              <button className="btn-primary w-full justify-center" onClick={handleSaveNewPin} disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {busy ? 'Saving...' : 'Save New PIN & Sign In'}
              </button>
            </div>
          )}

          <div className="mt-6 flex items-center justify-center gap-1.5 text-sm text-slate-500">
            <ArrowLeft className="h-4 w-4" />
            <a href="/" className="font-medium text-brand-700 hover:text-brand-800">Back to Prayer Display</a>
          </div>
        </div>
      </div>
    </div>
  );
}
