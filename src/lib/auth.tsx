import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import { verifyPin, hasPin, savePin } from './pinAuth';
import type { UserRole } from './types';

export interface AuthContextValue {
  user: User | null;
  role: UserRole;
  /** True when signed in via the built-in demo mode (no live Supabase auth). */
  demo: boolean;
  loading: boolean;
  signInWithPin: (pin: string) => Promise<void>;
  /** Sends a login OTP. Returns the code only in demo/fallback mode (no real email). */
  sendLoginOtp: (email: string) => Promise<string | null>;
  verifyLoginOtp: (email: string, code: string) => Promise<void>;
  /** Saves a new PIN after a verified OTP reset and signs the admin in. */
  completePinReset: (pin: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SESSION_KEY = 'masjid_demo_session';

// Fixed fallback admin account used until live Supabase auth is connected.
export const FALLBACK_ADMIN = {
  email: 'admin@masjidenoor.org',
  password: 'Admin@123',
  role: 'Super Admin' as UserRole,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(false);
  const pendingOtp = useRef<{ email: string; code: string } | null>(null);
  const otpVerifiedEmail = useRef<string | null>(null);
  const [role, setRole] = useState<UserRole>(FALLBACK_ADMIN.role);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setDemo(window.localStorage.getItem(SESSION_KEY) === '1');
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  function startDemoSession(selectedRole: UserRole) {
    window.localStorage.setItem(SESSION_KEY, '1');
    setDemo(true);
    setRole(selectedRole);
  }

  async function signInWithPin(pin: string) {
    if (!hasPin()) throw new Error('PIN_NOT_SET');
    if (await verifyPin(pin)) {
      startDemoSession(FALLBACK_ADMIN.role);
      return;
    }
    throw new Error('Invalid 6-digit PIN');
  }

  async function sendLoginOtp(email: string): Promise<string | null> {
    if (!isSupabaseConfigured) {
      if (email.trim().toLowerCase() !== FALLBACK_ADMIN.email) {
        throw new Error('No admin account found for this email.');
      }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      pendingOtp.current = { email: email.trim().toLowerCase(), code };
      // Demo/fallback mode: no real email is delivered; the caller shows the code.
      return code;
    }
    const r = await supabase.auth.signInWithOtp({ email });
    if (r.error) throw new Error(r.error.message);
    return null;
  }

  async function verifyLoginOtp(email: string, code: string) {
    if (!isSupabaseConfigured) {
      const pending = pendingOtp.current;
      if (!pending || pending.email !== email.trim().toLowerCase()) {
        throw new Error('No verification code was sent to this email. Please request a new code.');
      }
      if (pending.code !== code) throw new Error('Invalid verification code.');
      pendingOtp.current = null;
      otpVerifiedEmail.current = email.trim().toLowerCase();
      return;
    }
    const r = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (r.error) throw new Error(r.error.message);
    otpVerifiedEmail.current = email.trim().toLowerCase();
  }

  async function completePinReset(pin: string) {
    if (!otpVerifiedEmail.current) {
      throw new Error('Verify your email with the 6-digit code before setting a new PIN.');
    }
    await savePin(pin);
    otpVerifiedEmail.current = null;
    startDemoSession(FALLBACK_ADMIN.role);
  }

  async function signOut() {
    if (isSupabaseConfigured && !demo) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
      setUser(null);
      return;
    }
    window.localStorage.removeItem(SESSION_KEY);
    setDemo(false);
    setRole(FALLBACK_ADMIN.role);
  }

  const value: AuthContextValue = {
    user,
    role: demo ? role : FALLBACK_ADMIN.role,
    demo,
    loading,
    signInWithPin,
    sendLoginOtp,
    verifyLoginOtp,
    completePinReset,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
