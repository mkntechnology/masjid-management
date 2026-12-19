import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import type { UserRole } from './types';

export type AuthMethod = 'password' | 'otp';

export interface AuthContextValue {
  user: User | null;
  role: UserRole;
  /** True when signed in via the built-in demo mode (no live Supabase auth). */
  demo: boolean;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signInWithOtp: (email: string) => Promise<void>;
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

  async function signInWithPassword(email: string, password: string) {
    if (!isSupabaseConfigured) {
      if (
        email.trim().toLowerCase() === FALLBACK_ADMIN.email &&
        password === FALLBACK_ADMIN.password
      ) {
        startDemoSession(FALLBACK_ADMIN.role);
        return;
      }
      throw new Error('Invalid email or password.');
    }
    const r = await supabase.auth.signInWithPassword({ email, password });
    if (r.error) throw new Error(r.error.message);
  }

  async function signInWithOtp(email: string) {
    if (!isSupabaseConfigured) {
      if (email.trim().toLowerCase() === FALLBACK_ADMIN.email) {
        startDemoSession(FALLBACK_ADMIN.role);
        return;
      }
      throw new Error('No admin account found for this email.');
    }
    const r = await supabase.auth.signInWithOtp({ email });
    if (r.error) throw new Error(r.error.message);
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
    signInWithPassword,
    signInWithOtp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
