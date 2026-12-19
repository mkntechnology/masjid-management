/*
# Seed operations data: staff, madrasah, assets, bookings, rentals, prayer times, announcements

1. Inserts
- 5 staff with attendance (last 7 days) and Nov/Dec salary payments.
- 10 madrasah students with attendance (last 3 days) and Nov/Dec fee payments.
- 7 assets, 4 maintenance logs, 6 hall bookings, 4 waqf rentals.
- 7 prayer times, 7 special schedules (Ramadan + Eid), 6 ticker announcements.
2. Security
- No policy changes.
*/

INSERT INTO staff (masjid_id, name, role, phone, monthly_salary, joined_at)
SELECT '00000000-0000-0000-0000-000000000001', d.name, d.role, d.phone, d.salary, d.joined::date
FROM (VALUES
  ('Imam Abdul Sattar', 'Imam', '+91 94440 22001', 15000, '2019-03-01'),
  ('Muezzin Ibrahim', 'Muezzin', '+91 94440 22002', 10000, '2020-06-15'),
  ('Ustad Zainul Abideen', 'Ustad', '+91 94440 22003', 12000, '2021-01-10'),
  ('Ustad Sadiq Hussain', 'Ustad', '+91 94440 22004', 11000, '2022-07-01'),
  ('Rasool Jan', 'Cleaner', '+91 94440 22005', 5000, '2023-02-01')
) AS d(name, role, phone, salary, joined);

INSERT INTO staff_attendance (masjid_id, staff_id, attendance_date, status)
SELECT st.masjid_id, st.id,
  (CURRENT_DATE - (n.n || ' days')::interval)::date,
  CASE WHEN st.role = 'Cleaner' AND n.n = 2 THEN 'Leave'
       WHEN st.name = 'Muezzin Ibrahim' AND n.n = 4 THEN 'Absent'
       ELSE 'Present' END
FROM staff st CROSS JOIN generate_series(0, 6) AS n(n);

INSERT INTO salary_payments (masjid_id, staff_id, year, month, amount, payment_mode, paid_at)
SELECT st.masjid_id, st.id, 2025, m.m, st.monthly_salary, 'Cash', make_date(2025, m.m, 1)
FROM staff st CROSS JOIN (VALUES (11), (12)) AS m(m);

INSERT INTO madrasah_students (masjid_id, name, guardian_name, batch, monthly_fee, admitted_at)
SELECT '00000000-0000-0000-0000-000000000001', d.name, d.guardian, d.batch, d.fee, d.adm::date
FROM (VALUES
  ('Ahmed Faizur Rahman', 'M. Abdul Rahman', 'Batch A (5:30-7:00 AM)', 300, '2023-06-01'),
  ('Mohamed Yasin', 'G. Abdul Salaam', 'Batch A (5:30-7:00 AM)', 300, '2023-08-15'),
  ('Huzaifa Hussain Basha', 'T. Hussain Basha', 'Batch B (4:30-6:30 PM)', 300, '2024-01-10'),
  ('Abdullah Mueen', 'B. Mueenuddin', 'Batch B (4:30-6:30 PM)', 350, '2024-01-10'),
  ('Sufiyan Jalaludeen', 'P. Jalaludeen', 'Batch B (4:30-6:30 PM)', 300, '2024-06-20'),
  ('Ilyas Hanifa', 'Z. Mohamed Hanifa', 'Batch A (5:30-7:00 AM)', 300, '2024-07-01'),
  ('Fatima Noor', 'S. Mohamed Yusuf', 'Batch C (Girls 10-12 AM)', 250, '2024-07-15'),
  ('Mariyam Mueenuddin', 'B. Mueenuddin', 'Batch C (Girls 10-12 AM)', 250, '2024-07-15'),
  ('Ayesha Salaam', 'G. Abdul Salaam', 'Batch C (Girls 10-12 AM)', 250, '2025-01-05'),
  ('Abu Bakr Ali', 'J. Mohammed Ali', 'Batch B (4:30-6:30 PM)', 300, '2025-02-01')
) AS d(name, guardian, batch, fee, adm);

INSERT INTO madrasah_attendance (masjid_id, student_id, attendance_date, present)
SELECT ms.masjid_id, ms.id,
  (CURRENT_DATE - (n.n || ' days')::interval)::date,
  ((n.n + (ascii(right(ms.name, 1))) % 5) <> 0)
FROM madrasah_students ms CROSS JOIN generate_series(0, 2) AS n(n);

INSERT INTO madrasah_payments (masjid_id, student_id, year, month, amount, paid_at)
SELECT ms.masjid_id, ms.id, 2025, m.m, ms.monthly_fee, make_date(2025, m.m, 3)
FROM madrasah_students ms CROSS JOIN (VALUES (11), (12)) AS m(m);

INSERT INTO assets (masjid_id, name, category, "condition", purchased_at)
SELECT '00000000-0000-0000-0000-000000000001', d.name, d.cat, d.cond, d.purch::date
FROM (VALUES
  ('AC - Main Hall (2 Ton)', 'AC', 'Good', '2022-04-12'),
  ('AC - Womens Section (1.5 Ton)', 'AC', 'Needs Repair', '2021-11-20'),
  ('Mic & Sound System', 'Mic/Sound System', 'Good', '2019-08-30'),
  ('Wireless Mic Set', 'Mic/Sound System', 'Good', '2023-03-14'),
  ('Diesel Generator 15KVA', 'Generator', 'Good', '2020-02-01'),
  ('Water Motor 1HP', 'Water Motor', 'Needs Repair', '2018-06-11'),
  ('Overhead Tank Motor', 'Water Motor', 'Good', '2020-09-25')
) AS d(name, cat, cond, purch);

INSERT INTO maintenance_logs (masjid_id, asset_id, description, cost, vendor, logged_at)
SELECT a.masjid_id, a.id, d.descr, d.cost, d.vendor, d.dt::date
FROM assets a
JOIN (VALUES
  ('AC - Womens Section (1.5 Ton)', 'Gas refill and servicing', 2400, 'Coolfix Services', '2025-10-15'),
  ('Water Motor 1HP', 'Winding repair', 5400, 'Raj Electricals', '2025-12-16'),
  ('Mic & Sound System', 'Amplifier repair', 14500, 'Feroz Electricals', '2025-10-18'),
  ('Diesel Generator 15KVA', 'Oil change and filter', 3200, 'Sundaram Generators', '2025-11-08')
) AS d(aname, descr, cost, vendor, dt) ON d.aname = a.name;

INSERT INTO hall_bookings (masjid_id, event_name, booked_by, booking_date, amount, status)
SELECT '00000000-0000-0000-0000-000000000001', d.event, d.by, d.dt::date, d.amt, d.status
FROM (VALUES
  ('Walima Reception - Sait Family', 'U. Sulaiman Sait', '2025-12-21', 5000, 'Confirmed'),
  ('Aqeeqah - Hussain Basha', 'T. Hussain Basha', '2025-12-28', 3000, 'Confirmed'),
  ('Madrasah Annual Day', 'Madrasah Committee', '2026-01-11', 0, 'Confirmed'),
  ('Urs Programme', 'Anjuman Committee', '2026-01-25', 2000, 'Confirmed'),
  ('Walima - Yaqoob Sait Family', 'I. Yaqoob Sait', '2025-11-16', 5000, 'Completed'),
  ('Quran Competition', 'Madrasah Committee', '2025-10-05', 0, 'Completed')
) AS d(event, by, dt, amt, status);

INSERT INTO rentals (masjid_id, shop_name, tenant_name, monthly_rent, status)
SELECT '00000000-0000-0000-0000-000000000001', d.shop, d.tenant, d.rent, d.status
FROM (VALUES
  ('Shop 1 - Mosque Front', 'Ansari Provision Store', 4500, 'Occupied'),
  ('Shop 2 - Mosque Front', 'Madina Textiles', 5000, 'Occupied'),
  ('Shop 3 - East Side', 'Bismi Bakery', 3500, 'Occupied'),
  ('Shop 4 - East Side', 'Vacant', 3000, 'Vacant')
) AS d(shop, tenant, rent, status);

INSERT INTO prayer_times (masjid_id, prayer, kind, adhan, iqamah, sort)
SELECT '00000000-0000-0000-0000-000000000001', d.prayer, d.kind, d.adhan::time, d.iqamah::time, d.sort
FROM (VALUES
  ('Fajr', 'waqt', '05:05', '05:30', 1),
  ('Sunrise', 'sunrise', '06:20', NULL, 2),
  ('Dhuhr', 'waqt', '12:20', '13:15', 3),
  ('Asr', 'waqt', '15:30', '16:00', 4),
  ('Maghrib', 'waqt', '17:55', '18:00', 5),
  ('Isha', 'waqt', '19:10', '19:35', 6),
  ('Jumu''ah', 'jumah', '12:20', '13:00', 7)
) AS d(prayer, kind, adhan, iqamah, sort);

INSERT INTO special_schedules (masjid_id, kind, label, time_value, sort)
SELECT '00000000-0000-0000-0000-000000000001', d.kind, d.label, d.tv, d.sort
FROM (VALUES
  ('Ramadan', 'Sehri Ends (Imsak)', '04:35', 1),
  ('Ramadan', 'Fajr Iqamah (Jamath)', '05:00', 2),
  ('Ramadan', 'Iftar (Maghrib)', '18:05', 3),
  ('Ramadan', 'Taraweeh Jamath', '19:30', 4),
  ('Ramadan', 'Tahajjud Jamath (Last 10)', '03:30', 5),
  ('Eid', 'Eid-ul-Fitr Jamath', '08:00', 1),
  ('Eid', 'Eid-ul-Adha Jamath', '08:30', 2)
) AS d(kind, label, tv, sort);

INSERT INTO announcements (masjid_id, text, active)
SELECT '00000000-0000-0000-0000-000000000001', d.text, true
FROM (VALUES
  ('Ramadan Kareem - Taraweeh jamath after Isha at 7:30 PM insha Allah'),
  ('Zakat collection drive this week - contact the Treasurer for eligibility'),
  ('New wuzu khana construction underway - please use the temporary ablution area'),
  ('Madrasah admissions open for the new academic year - contact Ustad Zainul'),
  ('Hall bookings for Walima and Aqeeqah accepted at the office - Rs. 3000 onwards'),
  ('Monthly Pirivu for December is due - kindly pay before the 25th')
) AS d(text);
