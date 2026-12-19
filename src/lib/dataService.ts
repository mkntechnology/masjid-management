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

function withFallback<T>(table: string, fallback: T[], order?: string): Promise<T[]> {
  if (!isSupabaseConfigured) return Promise.resolve(fallback);
  return fromSupabase<T>(table, order);
}

export async function getMasjid(): Promise<Masjid> {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('masajid').select('*').eq('id', MASJID_ID).maybeSingle();
    if (!error && data) return data as Masjid;
  }
  return mock.masjid;
}

export const getFamilies = () => withFallback('families', mock.families, 'created_at');
export const getDonations = () => withFallback('donations', mock.donations, 'donated_at');
export const getExpenses = () => withFallback('expenses', mock.expenses, 'spent_at');
export const getDues = () => withFallback('dues', mock.dues);
export const getStaff = () => withFallback('staff', mock.staff);
export const getSalaryPayments = () => withFallback('salary_payments', mock.salaryPayments);
export const getStudents = () => withFallback('madrasah_students', mock.madrasahStudents);
export const getAssets = () => withFallback('assets', mock.assets);
export const getMaintenanceLogs = () => withFallback('maintenance_logs', mock.maintenanceLogs);
export const getHallBookings = () => withFallback('hall_bookings', mock.hallBookings);
export const getRentals = () => withFallback('rentals', mock.rentals);
export const getPrayerTimes = () => withFallback('prayer_times', mock.prayerTimes);
export const getSpecialSchedules = () => withFallback('special_schedules', mock.specialSchedules);
export const getAnnouncements = () => withFallback('announcements', mock.announcements);
export const getAuditLogs = () => withFallback('audit_logs', mock.auditLogs, 'created_at');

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

export async function updateFamily(
  id: string,
  f: Omit<Family, 'id'>,
  members: Omit<FamilyMember, 'id' | 'family_id'>[],
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('families').update(f).eq('id', id);
  if (error) throw new Error(error.message);
  await supabase.from('family_members').delete().eq('family_id', id);
  if (members.length) {
    const rows = members.map((m) => ({ ...m, family_id: id }));
    await supabase.from('family_members').insert(rows);
  }
}

export async function deleteRecord(table: string, id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---- prayer & TV display ----

export async function updatePrayerTime(t: PrayerTime): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('prayer_times')
    .update({ adhan: t.adhan, iqamah: t.iqamah, prayer: t.prayer })
    .eq('id', t.id);
  if (error) throw new Error(error.message);
}

export async function updateSpecialSchedule(s: SpecialSchedule): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('special_schedules')
    .update({ label: s.label, time_value: s.time_value, kind: s.kind })
    .eq('id', s.id);
  if (error) throw new Error(error.message);
}

export async function insertSpecialSchedule(
  s: Omit<SpecialSchedule, 'id'>,
): Promise<SpecialSchedule> {
  if (!isSupabaseConfigured) return { ...s, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('special_schedules')
    .insert({ ...s, masjid_id: MASJID_ID })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as SpecialSchedule;
}

export async function deleteSpecialSchedule(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('special_schedules').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertAnnouncement(a: Omit<Announcement, 'id'>): Promise<Announcement> {
  if (!isSupabaseConfigured) return { ...a, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('announcements')
    .insert({ ...a, masjid_id: MASJID_ID })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function updateAnnouncement(a: Announcement): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('announcements')
    .update({ text: a.text, active: a.active })
    .eq('id', a.id);
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateHijriOffset(offset: number): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('masajid')
    .update({ hijri_offset: offset })
    .eq('id', MASJID_ID);
  if (error) throw new Error(error.message);
}

// ---- staff & payroll ----

export async function insertStaff(s: Omit<Staff, 'id'>): Promise<Staff> {
  if (!isSupabaseConfigured) return { ...s, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('staff').insert({ ...s, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as Staff;
}

export async function updateStaff(id: string, s: Omit<Staff, 'id'>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('staff').update(s).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertStaffAttendance(a: Omit<StaffAttendance, 'id'>): Promise<StaffAttendance> {
  if (!isSupabaseConfigured) return { ...a, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('staff_attendance').insert({ ...a, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as StaffAttendance;
}

export async function insertSalaryPayment(p: Omit<SalaryPayment, 'id'>): Promise<SalaryPayment> {
  if (!isSupabaseConfigured) return { ...p, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('salary_payments').insert({ ...p, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as SalaryPayment;
}

// ---- madrasah ----

export async function insertStudent(s: Omit<MadrasahStudent, 'id'>): Promise<MadrasahStudent> {
  if (!isSupabaseConfigured) return { ...s, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('madrasah_students').insert({ ...s, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as MadrasahStudent;
}

export async function updateStudent(id: string, s: Omit<MadrasahStudent, 'id'>): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('madrasah_students').update(s).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertMadrasahAttendance(
  a: Omit<MadrasahAttendance, 'id'>,
): Promise<MadrasahAttendance> {
  if (!isSupabaseConfigured) return { ...a, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('madrasah_attendance').insert({ ...a, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as MadrasahAttendance;
}

export async function insertMadrasahPayment(p: Omit<MadrasahPayment, 'id'>): Promise<MadrasahPayment> {
  if (!isSupabaseConfigured) return { ...p, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('madrasah_payments').insert({ ...p, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as MadrasahPayment;
}

// ---- assets & facilities ----

export async function insertAsset(a: Omit<Asset, 'id'>): Promise<Asset> {
  if (!isSupabaseConfigured) return { ...a, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('assets').insert({ ...a, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as Asset;
}

export async function insertMaintenanceLog(m: Omit<MaintenanceLog, 'id'>): Promise<MaintenanceLog> {
  if (!isSupabaseConfigured) return { ...m, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('maintenance_logs').insert({ ...m, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as MaintenanceLog;
}

export async function insertHallBooking(b: Omit<HallBooking, 'id'>): Promise<HallBooking> {
  if (!isSupabaseConfigured) return { ...b, id: crypto.randomUUID() };
  const { data, error } = await supabase
    .from('hall_bookings').insert({ ...b, masjid_id: MASJID_ID }).select().single();
  if (error) throw new Error(error.message);
  return data as HallBooking;
}

export async function updateHallBookingStatus(id: string, status: HallBooking['status']): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('hall_bookings').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateRentalStatus(id: string, status: Rental['status']): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('rentals').update({ status }).eq('id', id);
  if (error) throw new Error(error.message);
}

// ---- settings ----

export async function updateMasjidProfile(
  p: Pick<Masjid, 'name' | 'address' | 'phone' | 'currency' | 'receipt_prefix'>,
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.from('masajid').update(p).eq('id', MASJID_ID);
  if (error) throw new Error(error.message);
}
