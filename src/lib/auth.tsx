import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import { verifyPin, hasPin, savePin, hashPin } from './pinAuth';
import { loadUsers, SUPER_ADMIN_ID, MODULES, type AppUser, type ModuleKey } from './userStore';
import type { UserRole } from './types';

export interface AuthContextValue {
  user: User | null;
  role: UserRole;
  /** True when signed in via the built-in demo mode (no live Supabase auth). */
  demo: boolean;
  loading: boolean;
  /** The signed-in app user (name/role/modules), or null for the fallback Super Admin. */
  sessionUser: AppUser | null;
  isSuperAdmin: boolean;
  canAccess: (module: ModuleKey) => boolean;
  homePath: () => string;
  signInWithPin: (pin: string) => Promise<void>;
  /** Sends a login OTP. Returns the code only in demo/fallback mode (no real email). */
  sendLoginOtp: (email: string) => Promise<string | null>;
  verifyLoginOtp: (email: string, code: string) => Promise<void>;
  /** Saves a new PIN after a verified OTP reset and signs the admin in. */
  completePinReset: (pin: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const SESSION_KEY = 'masjid_demo_session';
const SESSION_USER_KEY = 'masjid_session_user_id';

// Fixed fallback admin account used until live Supabase auth is connected.
// Its PIN is the legacy single-PIN hash in pinAuth; it always has full access.
export const FALLBACK_ADMIN = {
  email: 'admin@masjidenoor.org',
  role: 'Super Admin' as UserRole,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [demo, setDemo] = useState(false);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const pendingOtp = useRef<{ email: string; code: string } | null>(null);
  const otpVerifiedEmail = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      const active = window.localStorage.getItem(SESSION_KEY) === '1';
      setDemo(active);
      setSessionUserId(active ? window.localStorage.getItem(SESSION_USER_KEY) : null);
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

  function startSession(userId: string) {
    window.localStorage.setItem(SESSION_KEY, '1');
    window.localStorage.setItem(SESSION_USER_KEY, userId);
    setDemo(true);
    setSessionUserId(userId);
  }

  const sessionUser: AppUser | null =
    demo && sessionUserId && sessionUserId !== SUPER_ADMIN_ID
      ? loadUsers().find((u) => u.id === sessionUserId) ?? null
      : null;
  const isSuperAdmin = !demo || sessionUserId === SUPER_ADMIN_ID || sessionUserId === null;

  function canAccess(module: ModuleKey): boolean {
    if (isSuperAdmin) return true;
    return sessionUser?.active === true && sessionUser.modules.includes(module);
  }

  function homePath(): string {
    if (isSuperAdmin) return '/dashboard';
    const first = MODULES.find((m) => sessionUser?.modules.includes(m.key) && m.key !== 'tv');
    return first ? first.path : '/dashboard';
  }

  async function signInWithPin(pin: string) {
    if (!hasPin() && loadUsers().length === 0) throw new Error('PIN_NOT_SET');
    const entered = await hashPin(pin);
    const match = loadUsers().find((u) => u.active && u.pinHash === entered);
    if (match) {
      startSession(match.id);
      return;
    }
    if (await verifyPin(pin)) {
      startSession(SUPER_ADMIN_ID);
      return;
    }
    throw new Error('Invalid 6-digit PIN');
  }

  async function sendLoginOtp(email: string): Promise<string | null> {
    const normalized = email.trim().toLowerCase();
    if (!isSupabaseConfigured) {
      const known =
        normalized === FALLBACK_ADMIN.email || loadUsers().some((u) => u.active && u.email === normalized);
      if (!known) throw new Error('No admin account found for this email.');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      pendingOtp.current = { email: normalized, code };
      // Demo/fallback mode: no real email is delivered; the caller shows the code.
      return code;
    }
    const r = await supabase.auth.signInWithOtp({ email: normalized });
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
    startSession(SUPER_ADMIN_ID);
  }

  async function signOut() {
    if (isSupabaseConfigured && !demo) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
      setUser(null);
      return;
    }
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(SESSION_USER_KEY);
    setDemo(false);
    setSessionUserId(null);
  }

  const value: AuthContextValue = {
    user,
    role: FALLBACK_ADMIN.role,
    demo,
    loading,
    sessionUser,
    isSuperAdmin,
    canAccess,
    homePath,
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
