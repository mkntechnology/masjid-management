import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) ?? '';

/**
 * Singleton Supabase client. Credentials come from VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY. When they are absent (local dev / preview before
 * wiring) the app falls back to bundled seed data in src/lib/mockData.ts
 * and every screen still renders with realistic sample data.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
);
