export type Fund = 'General' | 'Zakat' | 'Sadaqah' | 'Fitra' | 'Construction';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
export type FamilyStatus = 'Active' | 'Moved/Transferred' | 'Non-Resident';
export type StaffRole = 'Imam' | 'Muezzin' | 'Ustad' | 'Cleaner';
export type UserRole = 'Super Admin' | 'President' | 'Treasurer' | 'Secretary';
export type ExpenseCategory =
  | 'Electricity'
  | 'Water'
  | 'Maintenance'
  | 'Imam/Muezzin Salary'
  | 'Repairs'
  | 'Miscellaneous';

export interface Masjid {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  currency: string;
  receipt_prefix: string;
  hijri_offset: number;
}

export interface Family {
  id: string;
  head_name: string;
  house_number: string;
  street_area: string;
  phone: string | null;
  monthly_pirivu: number;
  status: FamilyStatus;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  name: string;
  relation: string;
  age: number | null;
  gender: string | null;
}

export interface Donation {
  id: string;
  family_id: string | null;
  donor_name: string;
  receipt_no: string;
  amount: number;
  fund: Fund;
  payment_mode: PaymentMode;
  donated_at: string;
  notes: string | null;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  fund: Fund;
  vendor_name: string;
  amount: number;
  payment_mode: PaymentMode;
  spent_at: string;
  notes: string | null;
}

export interface Due {
  id: string;
  family_id: string;
  year: number;
  month: number;
  amount: number;
  status: 'Paid' | 'Pending';
  payment_mode: string | null;
  paid_at: string | null;
}

export interface Staff {
  id: string;
  name: string;
  role: StaffRole;
  phone: string | null;
  monthly_salary: number;
  joined_at: string;
}

export interface StaffAttendance {
  id: string;
  staff_id: string;
  attendance_date: string;
  status: 'Present' | 'Absent' | 'Leave';
}

export interface SalaryPayment {
  id: string;
  staff_id: string;
  year: number;
  month: number;
  amount: number;
  payment_mode: string;
  paid_at: string;
}

export interface MadrasahStudent {
  id: string;
  name: string;
  guardian_name: string | null;
  batch: string;
  monthly_fee: number;
  admitted_at: string;
}

export interface MadrasahAttendance {
  id: string;
  student_id: string;
  attendance_date: string;
  present: boolean;
}

export interface MadrasahPayment {
  id: string;
  student_id: string;
  year: number;
  month: number;
  amount: number;
  paid_at: string;
}

export interface Asset {
  id: string;
  name: string;
  category: string;
  condition: 'Good' | 'Needs Repair' | 'Out of Service';
  purchased_at: string | null;
}

export interface MaintenanceLog {
  id: string;
  asset_id: string;
  description: string;
  cost: number;
  vendor: string | null;
  logged_at: string;
}

export interface HallBooking {
  id: string;
  event_name: string;
  booked_by: string;
  booking_date: string;
  amount: number;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
}

export interface Rental {
  id: string;
  shop_name: string;
  tenant_name: string;
  monthly_rent: number;
  status: 'Occupied' | 'Vacant';
}

export interface PrayerTime {
  id: string;
  prayer: string;
  kind: 'waqt' | 'sunrise' | 'jumah';
  adhan: string;
  iqamah: string | null;
  sort: number;
}

export interface SpecialSchedule {
  id: string;
  kind: 'Ramadan' | 'Eid';
  label: string;
  time_value: string;
  sort: number;
}

export interface Announcement {
  id: string;
  text: string;
  active: boolean;
}

export interface AuditLog {
  id: string;
  user_role: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  module: string;
  summary: string;
  record_id: string | null;
  created_at: string;
}
