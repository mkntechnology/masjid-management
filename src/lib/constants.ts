// Fixed masjid id for the single-masjid deployment (future multi-masjid: per-tenant ids)
export const MASJID_ID = '00000000-0000-0000-0000-000000000001';

// Base fund types; admins can add custom fund types at runtime (stored locally).
export const FUNDS = ['General', 'Zakat', 'Sadaqah', 'Fitra', 'Construction'] as const;
export type BaseFund = (typeof FUNDS)[number];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Card'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const EXPENSE_CATEGORIES = [
  'Electricity',
  'Water',
  'Maintenance',
  'Imam/Muezzin Salary',
  'Repairs',
  'Miscellaneous',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const FAMILY_STATUSES = ['Active', 'Moved/Transferred', 'Non-Resident'] as const;
export type FamilyStatus = (typeof FAMILY_STATUSES)[number];

export const STAFF_ROLES = ['Imam', 'Muezzin', 'Ustad', 'Cleaner'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ASSET_CATEGORIES = ['AC', 'Mic/Sound System', 'Generator', 'Water Motor', 'Other'] as const;

export const USER_ROLES = ['Super Admin', 'President', 'Treasurer', 'Secretary'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Roles allowed to record/edit/delete financial entries (RBAC UI gating)
export const FINANCE_ROLES: UserRole[] = ['Super Admin', 'Treasurer'];

export const FUND_COLORS: Record<BaseFund, string> = {
  General: '#0f766e',
  Zakat: '#9f0f0f',
  Sadaqah: '#b45309',
  Fitra: '#1d4ed8',
  Construction: '#a16207',
};

export const CUSTOM_FUND_COLOR = '#4fa392';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
