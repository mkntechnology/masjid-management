import { isSupabaseConfigured, supabase } from './supabase';
import { MASJID_ID } from './mockData';
import type {
  Announcement, Asset, AuditLog, Donation, Due, Expense, Family,
  FamilyMember, HallBooking, MadrasahAttendance, MadrasahStudent,
  MaintenanceLog, Masjid, PrayerTime, Rental, SalaryPayment,
  SpecialSchedule, Staff, StaffAttendance, MadrasahPayment,
} from './types';
import * as mock from './mockData';

/**
 * Data layer: reads/writes live Supabase when credentials are present,
 * otherwise serves bundled demo data so every screen stays functional.
 */

async function fromSupabase<T>(table: string, order?: string): Promise<T[]> {
  if (!isSupabaseConfigured) return [];
  let query = supabase.from(table).select('*').eq('masjid_id', MASJID_ID);
  if (order) query = query.order(order, { ascending: false });
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

export async function getMasjid(): Promise<Masjid> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('masajid').select('*').eq('id', MASJID_ID).maybeSingle();
    if (!error && data) return data as Masjid;
  }
  return mock.masjid;
}

export const getFamilies = () => fromSupabase<Family>('families', 'created_at');
export const getDonations = () => fromSupabase<Donation>('donations', 'donated_at');
export const getExpenses = () => fromSupabase<Expense>('expenses', 'spent_at');
export const getDues = () => fromSupabase<Due>('dues');
export const getStaff = () => fromSupabase<Staff>('staff');
export const getSalaryPayments = () => fromSupabase<SalaryPayment>('salary_payments');
export const getStudents = () => fromSupabase<MadrasahStudent>('madrasah_students');
export const getAssets = () => fromSupabase<Asset>('assets');
export const getMaintenanceLogs = () => fromSupabase<MaintenanceLog>('maintenance_logs');
export const getHallBookings = () => fromSupabase<HallBooking>('hall_bookings');
export const getRentals = () => fromSupabase<Rental>('rentals');
export const getPrayerTimes = () => fromSupabase<PrayerTime>('prayer_times');
export const getSpecialSchedules = () => fromSupabase<SpecialSchedule>('special_schedules');
export const getAnnouncements = () => fromSupabase<Announcement>('announcements');
export const getAuditLogs = () => fromSupabase<AuditLog>('audit_logs', 'created_at');

export async function getFamilyMembers(): Promise<FamilyMember[]> {
  if (!isSupabaseConfigured) return mock.familyMembers;
  const { data, error } = await supabase.from('family_members').select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as FamilyMember[];
}

export async function getStaffAttendance(): Promise<StaffAttendance[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('staff_attendance').select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as StaffAttendance[];
}

export async function getMadrasahAttendance(): Promise<MadrasahAttendance[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('madrasah_attendance').select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as MadrasahAttendance[];
}

export async function getMadrasahPayments(): Promise<MadrasahPayment[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('madrasah_payments').select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as MadrasahPayment[];
}

export interface DashboardSnapshot {
  masjid: Masjid;
  families: Family[];
  donations: Donation[];
  expenses: Expense[];
  dues: Due[];
  staff: Staff[];
  students: MadrasahStudent[];
  assets: Asset[];
  bookings: HallBooking[];
  rentals: Rental[];
  offline: boolean;
}

export async function getDashboardData(): Promise<DashboardSnapshot> {
  const offline = !isSupabaseConfigured;
  if (offline) {
    return {
      masjid: mock.masjid,
      families: mock.families,
      donations: mock.donations,
      expenses: mock.expenses,
      dues: mock.dues,
      staff: mock.staff,
      students: mock.madrasahStudents,
      assets: mock.assets,
      bookings: mock.hallBookings,
      rentals: mock.rentals,
      offline: true,
    };
  }
  const results = await Promise.all([
    getMasjid(), getFamilies(), getDonations(), getExpenses(),
    getDues(), getStaff(), getStudents(), getAssets(),
    getHallBookings(), getRentals(),
  ]);
  return {
    masjid: results[0],
    families: results[1],
    donations: results[2],
    expenses: results[3],
    dues: results[4],
    staff: results[5],
    students: results[6],
    assets: results[7],
    bookings: results[8],
    rentals: results[9],
    offline: false,
  };
}

// ---- mutations (used by finance/family forms in later parts) ----

export async function insertDonation(d: Omit<Donation, 'id'>): Promise<Donation> {
  if (!isSupabaseConfigured) return { ...d, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('donations').insert({ ...d, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as Donation;
}

export async function insertExpense(e: Omit<Expense, 'id'>): Promise<Expense> {
  if (!isSupabaseConfigured) return { ...e, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('expenses').insert({ ...e, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as Expense;
}

export async function insertFamily(
  f: Omit<Family, 'id'>,
  members: Omit<FamilyMember, 'id' | 'family_id'>[],
): Promise<Family> {
  if (!isSupabaseConfigured) return { ...f, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('families').insert({ ...f, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  if (members.length) {
    const rows = members.map((m) => ({ ...m, family_id: (data as Family).id }));
    await supabase.from('family_members').insert(rows);
  }
  return data as Family;
}

export async function deleteRecord(table: string, id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new Error(error.message);
}
