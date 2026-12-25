import { hashPin } from './pinAuth';

export type ModuleKey =
  | 'dashboard' | 'families' | 'finance' | 'prayer' | 'tv'
  | 'staff' | 'madrasah' | 'assets' | 'settings';

export const MODULES: { key: ModuleKey; label: string; path: string }[] = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard' },
  { key: 'families', label: 'Families', path: '/families' },
  { key: 'finance', label: 'Finance & Donations', path: '/finance' },
  { key: 'prayer', label: 'Prayer Times', path: '/prayer-times' },
  { key: 'tv', label: 'TV Display', path: '/tv-display' },
  { key: 'staff', label: 'Staff & Payroll', path: '/staff' },
  { key: 'madrasah', label: 'Madrasah', path: '/madrasah' },
  { key: 'assets', label: 'Assets & Facilities', path: '/assets' },
  { key: 'settings', label: 'Settings & Audit', path: '/settings' },
];

export const ALL_MODULE_KEYS: ModuleKey[] = MODULES.map((m) => m.key);

export const ROLE_LABELS = ['Super Admin', 'President', 'Treasurer', 'Secretary', 'Imam', 'Custom'];

export const ROLE_PRESETS: Record<string, ModuleKey[]> = {
  'Super Admin': ALL_MODULE_KEYS,
  President: ['dashboard', 'families', 'finance', 'prayer', 'tv', 'staff', 'madrasah', 'assets'],
  Treasurer: ['dashboard', 'finance'],
  Secretary: ['dashboard', 'families', 'staff', 'madrasah', 'assets'],
  Imam: ['prayer', 'tv', 'madrasah'],
};

export interface AppUser {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  pinHash: string;
  modules: ModuleKey[];
  active: boolean;
}

export const SUPER_ADMIN_ID = 'super-admin';

const USERS_KEY = 'masjid_users_v1';

export function loadUsers(): AppUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as AppUser[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: AppUser[]): void {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function buildUser(
  fields: { name: string; email: string; roleLabel: string; pin: string; modules: ModuleKey[]; active: boolean },
  id?: string,
): Promise<AppUser> {
  return {
    id: id ?? `user-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    name: fields.name.trim(),
    email: fields.email.trim().toLowerCase(),
    roleLabel: fields.roleLabel,
    pinHash: await hashPin(fields.pin),
    modules: fields.modules,
    active: fields.active,
  };
}

export function isSuperAdminSession(s: { id: string } | null | undefined): boolean {
  return s?.id === SUPER_ADMIN_ID;
}
