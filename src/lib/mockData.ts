import type {
  Announcement, Asset, AuditLog, Donation, Due, Expense, Family,
  HallBooking, MaintenanceLog, Masjid, MadrasahStudent, PrayerTime,
  Rental, SalaryPayment, SpecialSchedule, Staff,
} from './types';

// Deterministic uuid generator so offline mock data has stable ids.
let seedCounter = 0;
function uid(): string {
  seedCounter += 1;
  return `00000000-0000-4000-8000-${String(seedCounter).padStart(12, '0')}`;
}

export const MASJID_ID = '00000000-0000-0000-0000-000000000001';

export const masjid: Masjid = {
  id: MASJID_ID,
  name: 'Masjid-e-Noor',
  address: '12, Big Mosque Street, Triplicane, Chennai - 600005',
  phone: '+91 44 2856 1234',
  currency: 'INR',
  receipt_prefix: 'MZN',
  hijri_offset: 0,
};

export const families: Family[] = [
  ['Alhaj M. Abdul Rahman', '1/1', 'Big Mosque Street, Triplicane', '+91 98400 11111', 500, 'Active'],
  ['S. Mohamed Yusuf', '1/4', 'Big Mosque Street, Triplicane', '+91 98400 11112', 300, 'Active'],
  ['H. Abdul Wahab', '2/7', 'Quaid-e-Millet Road, Triplicane', '+91 98400 11113', 250, 'Active'],
  ['K. Fakruddin', '3/12', 'Pycrofts Road, Royapettah', '+91 98400 11114', 400, 'Active'],
  ['M. Syed Ibrahim', '4/3', 'Walaja Badusha Street, Triplicane', '+91 98400 11115', 200, 'Active'],
  ['A. Kasim Mydeen', '5/8', 'Ratlam Street, Egmore', '+91 98400 11116', 350, 'Active'],
  ['N. Sheikh Abdullah', '6/2', 'Anderson Street, Parrys', '+91 98400 11117', 300, 'Active'],
  ['U. Sulaiman Sait', '7/5', 'Mint Street, Sowcarpet', '+91 98400 11118', 600, 'Active'],
  ['R. Abdul Majeed', '8/9', 'Armenian Street, George Town', '+91 98400 11119', 250, 'Active'],
  ['J. Mohammed Ali', '9/6', 'Mannadi, George Town', '+91 98400 11120', 300, 'Non-Resident'],
  ['T. Hussain Basha', '10/2', 'Royapettah High Road, Royapettah', '+91 98400 11121', 200, 'Active'],
  ['S. Amiruddin', '11/4', 'Royapettah High Road, Royapettah', '+91 98400 11122', 250, 'Moved/Transferred'],
  ['V. Najumudeen', '12/7', 'Westcott Road, Royapettah', '+91 98400 11123', 300, 'Active'],
  ['B. Mueenuddin', '13/3', 'Peters Road, Royapettah', '+91 98400 11124', 450, 'Active'],
  ['Y. Abdul Qadir', '14/1', 'Bazaar Street, Mylapore', '+91 98400 11125', 300, 'Active'],
  ['Z. Mohamed Hanifa', '15/6', 'Bazaar Street, Mylapore', '+91 98400 11126', 250, 'Active'],
  ['F. Sadiq Batcha', '16/8', 'Kutchery Road, Mylapore', '+91 98400 11127', 350, 'Active'],
  ['G. Abdul Salaam', '17/5', 'Luz Corner, Mylapore', '+91 98400 11128', 200, 'Active'],
  ['P. Jalaludeen', '18/9', 'San Thome High Road, San Thome', '+91 98400 11129', 300, 'Active'],
  ['I. Yaqoob Sait', '19/2', 'San Thome High Road, San Thome', '+91 98400 11130', 500, 'Active'],
].map(([head_name, house_number, street_area, phone, monthly_pirivu, status]) => ({
  id: uid(),
  head_name: head_name as string,
  house_number: house_number as string,
  street_area: street_area as string,
  phone: phone as string,
  monthly_pirivu: monthly_pirivu as number,
  status: status as Family['status'],
}));

const familyByName = new Map(families.map((f) => [f.head_name, f]));

const memberRows: [string, string, string, number, string][] = [
  ['Alhaj M. Abdul Rahman', 'Bibi Jan Begum', 'Wife', 58, 'F'],
  ['Alhaj M. Abdul Rahman', 'M. Abdul Vahab', 'Son', 32, 'M'],
  ['Alhaj M. Abdul Rahman', 'Ayesha Begum', 'Daughter', 27, 'F'],
  ['S. Mohamed Yusuf', 'Shahida Begum', 'Wife', 45, 'F'],
  ['S. Mohamed Yusuf', 'S. Ahmed Fazil', 'Son', 19, 'M'],
  ['S. Mohamed Yusuf', 'S. Fatima Noor', 'Daughter', 15, 'F'],
  ['H. Abdul Wahab', 'Rahmath Unissa', 'Wife', 52, 'F'],
  ['H. Abdul Wahab', 'H. Abdul Raheem', 'Son', 24, 'M'],
  ['K. Fakruddin', 'Naseem Banu', 'Wife', 48, 'F'],
  ['K. Fakruddin', 'K. Mohammed Ilyas', 'Son', 21, 'M'],
  ['K. Fakruddin', 'K. Sana Fakruddin', 'Daughter', 17, 'F'],
  ['M. Syed Ibrahim', 'Aysha Syed', 'Wife', 41, 'F'],
  ['A. Kasim Mydeen', 'Fathima Mydeen', 'Wife', 44, 'F'],
  ['A. Kasim Mydeen', 'A. Mohammed Thameem', 'Son', 18, 'M'],
  ['N. Sheikh Abdullah', 'Rabiyathul Begum', 'Wife', 55, 'F'],
  ['N. Sheikh Abdullah', 'N. Abdul Khader', 'Son', 28, 'M'],
  ['U. Sulaiman Sait', 'Zohra Sait', 'Wife', 50, 'F'],
  ['U. Sulaiman Sait', 'U. Salman Sait', 'Son', 22, 'M'],
  ['U. Sulaiman Sait', 'U. Ayesha Sait', 'Daughter', 19, 'F'],
  ['R. Abdul Majeed', 'Mumtaz Begum', 'Wife', 46, 'F'],
  ['J. Mohammed Ali', 'Nazia Ali', 'Wife', 42, 'F'],
  ['J. Mohammed Ali', 'J. Abu Bakr', 'Son', 16, 'M'],
  ['T. Hussain Basha', 'Sharmeem Basha', 'Wife', 39, 'F'],
  ['T. Hussain Basha', 'T. Huzaifa Basha', 'Son', 12, 'M'],
  ['V. Najumudeen', 'Rahmath Najumudeen', 'Wife', 47, 'F'],
  ['B. Mueenuddin', 'Saira Mueenuddin', 'Wife', 43, 'F'],
  ['B. Mueenuddin', 'B. Abdullah Mueen', 'Son', 17, 'M'],
  ['B. Mueenuddin', 'B. Mariyam', 'Daughter', 13, 'F'],
  ['Y. Abdul Qadir', 'Hajira Abdul Qadir', 'Wife', 49, 'F'],
  ['Z. Mohamed Hanifa', 'Bilkis Hanifa', 'Wife', 45, 'F'],
  ['Z. Mohamed Hanifa', 'Z. Ilyas Hanifa', 'Son', 20, 'M'],
  ['F. Sadiq Batcha', 'Rukmani Batcha', 'Wife', 51, 'F'],
  ['G. Abdul Salaam', 'Aysha Salaam', 'Wife', 38, 'F'],
  ['G. Abdul Salaam', 'G. Mohammed Yasin', 'Son', 11, 'M'],
  ['P. Jalaludeen', 'Sheriffa Jalaludeen', 'Wife', 42, 'F'],
  ['P. Jalaludeen', 'P. Muhammad Sufiyan', 'Son', 14, 'M'],
  ['I. Yaqoob Sait', 'Sheeda Sait', 'Wife', 53, 'F'],
  ['I. Yaqoob Sait', 'I. Sulaiman Yaqoob', 'Son', 26, 'M'],
];

export const familyMembers = memberRows.map(([fhead, name, relation, age, gender]) => ({
  id: uid(),
  family_id: familyByName.get(fhead)!.id,
  name,
  relation,
  age,
  gender,
}));

const donationRows: [string, number, Donation['fund'], Donation['payment_mode'], string][] = [
  ['Alhaj M. Abdul Rahman', 25000, 'Construction', 'Bank Transfer', '2025-07-05'],
  ['Alhaj M. Abdul Rahman', 11000, 'Zakat', 'Cash', '2025-07-15'],
  ['U. Sulaiman Sait', 51000, 'Construction', 'Bank Transfer', '2025-07-22'],
  ['S. Mohamed Yusuf', 5000, 'General', 'UPI', '2025-08-02'],
  ['K. Fakruddin', 7500, 'Sadaqah', 'Cash', '2025-08-08'],
  ['Alhaj M. Abdul Rahman', 15000, 'Fitra', 'UPI', '2025-08-18'],
  ['B. Mueenuddin', 12000, 'Construction', 'Bank Transfer', '2025-08-25'],
  ['F. Sadiq Batcha', 3000, 'General', 'Cash', '2025-09-01'],
  ['I. Yaqoob Sait', 22000, 'Construction', 'Bank Transfer', '2025-09-09'],
  ['V. Najumudeen', 4000, 'Zakat', 'UPI', '2025-09-15'],
  ['U. Sulaiman Sait', 8000, 'Sadaqah', 'Card', '2025-09-22'],
  ['Y. Abdul Qadir', 6000, 'General', 'Cash', '2025-09-28'],
  ['Alhaj M. Abdul Rahman', 30000, 'Construction', 'Bank Transfer', '2025-10-03'],
  ['N. Sheikh Abdullah', 5000, 'General', 'UPI', '2025-10-11'],
  ['H. Abdul Wahab', 7000, 'Zakat', 'Cash', '2025-10-19'],
  ['R. Abdul Majeed', 2500, 'Sadaqah', 'UPI', '2025-10-26'],
  ['P. Jalaludeen', 9000, 'Construction', 'UPI', '2025-11-02'],
  ['Z. Mohamed Hanifa', 3500, 'General', 'Cash', '2025-11-08'],
  ['A. Kasim Mydeen', 14000, 'Fitra', 'Bank Transfer', '2025-11-14'],
  ['K. Fakruddin', 5000, 'Sadaqah', 'Cash', '2025-11-21'],
  ['T. Hussain Basha', 2000, 'General', 'UPI', '2025-11-28'],
  ['I. Yaqoob Sait', 18000, 'Construction', 'Bank Transfer', '2025-12-01'],
  ['Alhaj M. Abdul Rahman', 12000, 'Zakat', 'Cash', '2025-12-05'],
  ['S. Mohamed Yusuf', 4500, 'Sadaqah', 'UPI', '2025-12-09'],
  ['U. Sulaiman Sait', 26000, 'Construction', 'Bank Transfer', '2025-12-12'],
  ['B. Mueenuddin', 6500, 'General', 'Cash', '2025-12-14'],
  ['V. Najumudeen', 3000, 'Zakat', 'UPI', '2025-12-15'],
  ['F. Sadiq Batcha', 8500, 'Fitra', 'UPI', '2025-12-16'],
  ['G. Abdul Salaam', 2200, 'General', 'Cash', '2025-12-17'],
  ['Y. Abdul Qadir', 5500, 'Sadaqah', 'Cash', '2025-12-18'],
];

export const donations: Donation[] = donationRows.map(([donor, amount, fund, mode, date], i) => ({
  id: uid(),
  family_id: familyByName.get(donor)?.id ?? null,
  donor_name: donor,
  receipt_no: `MZN-${String(i + 1).padStart(4, '0')}`,
  amount,
  fund,
  payment_mode: mode,
  donated_at: date,
  notes: null,
}));

const expenseRows: [Expense['category'], Expense['fund'], string, number, Expense['payment_mode'], string][] = [
  ['Electricity', 'General', 'TNEB - Triplicane Section', 8500, 'Bank Transfer', '2025-07-10'],
  ['Water', 'General', 'Chennai Metro Water', 2400, 'Cash', '2025-07-12'],
  ['Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-07-31'],
  ['Maintenance', 'General', 'Sultan Traders', 4200, 'Cash', '2025-08-05'],
  ['Electricity', 'General', 'TNEB - Triplicane Section', 9200, 'Bank Transfer', '2025-08-10'],
  ['Repairs', 'General', 'Feroz Electricals', 6800, 'UPI', '2025-08-14'],
  ['Imam/Muezzin Salary', 'General', 'Muezzin Ibrahim', 10000, 'Cash', '2025-08-31'],
  ['Water', 'General', 'Chennai Metro Water', 2600, 'Cash', '2025-09-08'],
  ['Electricity', 'General', 'TNEB - Triplicane Section', 8800, 'Bank Transfer', '2025-09-11'],
  ['Maintenance', 'General', 'Sultan Traders', 3800, 'Cash', '2025-09-15'],
  ['Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-09-30'],
  ['Miscellaneous', 'General', 'Local Print Shop', 1200, 'Cash', '2025-10-04'],
  ['Electricity', 'General', 'TNEB - Triplicane Section', 9500, 'Bank Transfer', '2025-10-09'],
  ['Repairs', 'General', 'Feroz Electricals', 14500, 'UPI', '2025-10-18'],
  ['Imam/Muezzin Salary', 'General', 'Muezzin Ibrahim', 10000, 'Cash', '2025-10-31'],
  ['Water', 'General', 'Chennai Metro Water', 2500, 'Cash', '2025-11-07'],
  ['Electricity', 'General', 'TNEB - Triplicane Section', 9800, 'Bank Transfer', '2025-11-10'],
  ['Maintenance', 'General', 'Sultan Traders', 4500, 'Cash', '2025-11-14'],
  ['Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-11-30'],
  ['Miscellaneous', 'General', 'Sundaram Paints', 7600, 'UPI', '2025-12-03'],
  ['Electricity', 'General', 'TNEB - Triplicane Section', 10200, 'Bank Transfer', '2025-12-09'],
  ['Water', 'General', 'Chennai Metro Water', 2800, 'Cash', '2025-12-11'],
  ['Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-12-15'],
  ['Repairs', 'General', 'Coolfix Services', 5400, 'UPI', '2025-12-16'],
];

export const expenses: Expense[] = expenseRows.map(([category, fund, vendor, amount, mode, date]) => ({
  id: uid(),
  category,
  fund,
  vendor_name: vendor,
  amount,
  payment_mode: mode,
  spent_at: date,
  notes: null,
}));

export const dues: Due[] = families.flatMap((f) =>
  Array.from({ length: 12 }, (_, m) => {
    const month = m + 1;
    const pending = month === 12 || (month === 11 && f.status === 'Active' && f.monthly_pirivu > 400);
    return {
      id: uid(),
      family_id: f.id,
      year: 2025,
      month,
      amount: f.monthly_pirivu,
      status: (pending ? 'Pending' : 'Paid') as Due['status'],
      payment_mode: pending ? null : 'Cash',
      paid_at: pending ? null : `2025-${String(month).padStart(2, '0')}-05`,
    };
  }),
);

export const staff: Staff[] = [
  ['Imam Abdul Sattar', 'Imam', '+91 94440 22001', 15000, '2019-03-01'],
  ['Muezzin Ibrahim', 'Muezzin', '+91 94440 22002', 10000, '2020-06-15'],
  ['Ustad Zainul Abideen', 'Ustad', '+91 94440 22003', 12000, '2021-01-10'],
  ['Ustad Sadiq Hussain', 'Ustad', '+91 94440 22004', 11000, '2022-07-01'],
  ['Rasool Jan', 'Cleaner', '+91 94440 22005', 5000, '2023-02-01'],
].map(([name, role, phone, salary, joined]) => ({
  id: uid(),
  name: name as string,
  role: role as Staff['role'],
  phone: phone as string,
  monthly_salary: salary as number,
  joined_at: joined as string,
}));

export const salaryPayments: SalaryPayment[] = staff.flatMap((s) =>
  [11, 12].map((month) => ({
    id: uid(),
    staff_id: s.id,
    year: 2025,
    month,
    amount: s.monthly_salary,
    payment_mode: 'Cash',
    paid_at: `2025-${String(month).padStart(2, '0')}-01`,
  })),
);

export const madrasahStudents: MadrasahStudent[] = [
  ['Ahmed Faizur Rahman', 'M. Abdul Rahman', 'Batch A (5:30-7:00 AM)', 300, '2023-06-01'],
  ['Mohamed Yasin', 'G. Abdul Salaam', 'Batch A (5:30-7:00 AM)', 300, '2023-08-15'],
  ['Huzaifa Hussain Basha', 'T. Hussain Basha', 'Batch B (4:30-6:30 PM)', 300, '2024-01-10'],
  ['Abdullah Mueen', 'B. Mueenuddin', 'Batch B (4:30-6:30 PM)', 350, '2024-01-10'],
  ['Sufiyan Jalaludeen', 'P. Jalaludeen', 'Batch B (4:30-6:30 PM)', 300, '2024-06-20'],
  ['Ilyas Hanifa', 'Z. Mohamed Hanifa', 'Batch A (5:30-7:00 AM)', 300, '2024-07-01'],
  ['Fatima Noor', 'S. Mohamed Yusuf', 'Batch C (Girls 10-12 AM)', 250, '2024-07-15'],
  ['Mariyam Mueenuddin', 'B. Mueenuddin', 'Batch C (Girls 10-12 AM)', 250, '2024-07-15'],
  ['Ayesha Salaam', 'G. Abdul Salaam', 'Batch C (Girls 10-12 AM)', 250, '2025-01-05'],
  ['Abu Bakr Ali', 'J. Mohammed Ali', 'Batch B (4:30-6:30 PM)', 300, '2025-02-01'],
].map(([name, guardian, batch, fee, adm]) => ({
  id: uid(),
  name: name as string,
  guardian_name: guardian as string,
  batch: batch as string,
  monthly_fee: fee as number,
  admitted_at: adm as string,
}));

export const assets: Asset[] = [
  ['AC - Main Hall (2 Ton)', 'AC', 'Good', '2022-04-12'],
  ['AC - Womens Section (1.5 Ton)', 'AC', 'Needs Repair', '2021-11-20'],
  ['Mic & Sound System', 'Mic/Sound System', 'Good', '2019-08-30'],
  ['Wireless Mic Set', 'Mic/Sound System', 'Good', '2023-03-14'],
  ['Diesel Generator 15KVA', 'Generator', 'Good', '2020-02-01'],
  ['Water Motor 1HP', 'Water Motor', 'Needs Repair', '2018-06-11'],
  ['Overhead Tank Motor', 'Water Motor', 'Good', '2020-09-25'],
].map(([name, category, condition, purch]) => ({
  id: uid(),
  name: name as string,
  category: category as string,
  condition: condition as Asset['condition'],
  purchased_at: purch as string,
}));

export const maintenanceLogs: MaintenanceLog[] = [
  ['AC - Womens Section (1.5 Ton)', 'Gas refill and servicing', 2400, 'Coolfix Services', '2025-10-15'],
  ['Water Motor 1HP', 'Winding repair', 5400, 'Raj Electricals', '2025-12-16'],
  ['Mic & Sound System', 'Amplifier repair', 14500, 'Feroz Electricals', '2025-10-18'],
  ['Diesel Generator 15KVA', 'Oil change and filter', 3200, 'Sundaram Generators', '2025-11-08'],
].map(([aname, description, cost, vendor, date]) => {
  const asset = assets.find((a) => a.name === aname)!;
  return {
    id: uid(),
    asset_id: asset.id,
    description: description as string,
    cost: cost as number,
    vendor: vendor as string,
    logged_at: date as string,
  };
});

export const hallBookings: HallBooking[] = [
  ['Walima Reception - Sait Family', 'U. Sulaiman Sait', '2025-12-21', 5000, 'Confirmed'],
  ['Aqeeqah - Hussain Basha', 'T. Hussain Basha', '2025-12-28', 3000, 'Confirmed'],
  ['Madrasah Annual Day', 'Madrasah Committee', '2026-01-11', 0, 'Confirmed'],
  ['Urs Programme', 'Anjuman Committee', '2026-01-25', 2000, 'Confirmed'],
  ['Walima - Yaqoob Sait Family', 'I. Yaqoob Sait', '2025-11-16', 5000, 'Completed'],
  ['Quran Competition', 'Madrasah Committee', '2025-10-05', 0, 'Completed'],
].map(([event, by, date, amt, status]) => ({
  id: uid(),
  event_name: event as string,
  booked_by: by as string,
  booking_date: date as string,
  amount: amt as number,
  status: status as HallBooking['status'],
}));

export const rentals: Rental[] = [
  ['Shop 1 - Mosque Front', 'Ansari Provision Store', 4500, 'Occupied'],
  ['Shop 2 - Mosque Front', 'Madina Textiles', 5000, 'Occupied'],
  ['Shop 3 - East Side', 'Bismi Bakery', 3500, 'Occupied'],
  ['Shop 4 - East Side', 'Vacant', 3000, 'Vacant'],
].map(([shop, tenant, rent, status]) => ({
  id: uid(),
  shop_name: shop as string,
  tenant_name: tenant as string,
  monthly_rent: rent as number,
  status: status as Rental['status'],
}));

export const prayerTimes: PrayerTime[] = [
  ['Fajr', 'waqt', '05:05', '05:30', 1],
  ['Sunrise', 'sunrise', '06:20', null, 2],
  ['Dhuhr', 'waqt', '12:20', '13:15', 3],
  ['Asr', 'waqt', '15:30', '16:00', 4],
  ['Maghrib', 'waqt', '17:55', '18:00', 5],
  ['Isha', 'waqt', '19:10', '19:35', 6],
  ['Jumu\'ah', 'jumah', '12:20', '13:00', 7],
].map(([prayer, kind, adhan, iqamah, sort]) => ({
  id: uid(),
  prayer: prayer as string,
  kind: kind as PrayerTime['kind'],
  adhan: adhan as string,
  iqamah: iqamah as string | null,
  sort: sort as number,
}));

export const specialSchedules: SpecialSchedule[] = [
  ['Ramadan', 'Sehri Ends (Imsak)', '04:35', 1],
  ['Ramadan', 'Fajr Iqamah (Jamath)', '05:00', 2],
  ['Ramadan', 'Iftar (Maghrib)', '18:05', 3],
  ['Ramadan', 'Taraweeh Jamath', '19:30', 4],
  ['Ramadan', 'Tahajjud Jamath (Last 10)', '03:30', 5],
  ['Eid', 'Eid-ul-Fitr Jamath', '08:00', 1],
  ['Eid', 'Eid-ul-Adha Jamath', '08:30', 2],
].map(([kind, label, tv, sort]) => ({
  id: uid(),
  kind: kind as SpecialSchedule['kind'],
  label: label as string,
  time_value: tv as string,
  sort: sort as number,
}));

export const announcements: Announcement[] = [
  'Ramadan Kareem - Taraweeh jamath after Isha at 7:30 PM insha Allah',
  'Zakat collection drive this week - contact the Treasurer for eligibility',
  'New wuzu khana construction underway - please use the temporary ablution area',
  'Madrasah admissions open for the new academic year - contact Ustad Zainul',
  'Hall bookings for Walima and Aqeeqah accepted at the office - Rs. 3000 onwards',
  'Monthly Pirivu for December is due - kindly pay before the 25th',
].map((text) => ({ id: uid(), text, active: true }));

export const auditLogs: AuditLog[] = [
  ['CREATE', 'donations', 'Created Y. Abdul Qadir (₹5,500) Sadaqah', '2025-12-18T10:24:00Z'],
  ['CREATE', 'expenses', 'Created Coolfix Services (₹5,400) Repairs', '2025-12-16T15:02:00Z'],
  ['CREATE', 'donations', 'Created F. Sadiq Batcha (₹8,500) Fitra', '2025-12-16T11:47:00Z'],
  ['CREATE', 'donations', 'Created G. Abdul Salaam (₹2,200) General', '2025-12-17T09:12:00Z'],
  ['UPDATE', 'dues', 'Marked December Pirivu paid for B. Mueenuddin', '2025-12-14T18:30:00Z'],
  ['CREATE', 'donations', 'Created B. Mueenuddin (₹6,500) General', '2025-12-14T18:28:00Z'],
  ['DELETE', 'expenses', 'Deleted duplicate water bill entry (₹2,500)', '2025-12-12T14:05:00Z'],
  ['CREATE', 'donations', 'Created U. Sulaiman Sait (₹26,000) Construction', '2025-12-12T12:40:00Z'],
  ['UPDATE', 'families', 'Updated contact phone for S. Amiruddin', '2025-12-10T16:22:00Z'],
  ['CREATE', 'donations', 'Created V. Najumudeen (₹3,000) Zakat', '2025-12-15T08:15:00Z'],
].map(([action, module, summary, created], i) => ({
  id: uid(),
  user_role: (['Treasurer', 'Secretary', 'President', 'Super Admin'] as const)[i % 4],
  action: action as AuditLog['action'],
  module: module as string,
  summary: summary as string,
  record_id: null,
  created_at: created as string,
}));
