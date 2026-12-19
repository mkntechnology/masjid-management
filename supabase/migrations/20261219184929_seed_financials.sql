/*
# Seed financial data: donations, expenses, dues

1. Inserts
- 30 donations over Jul-Dec 2025, fund-tagged, linked to families by head name.
- 24 expenses over Jul-Dec 2025.
- 12 months of 2025 dues per family; Dec pending, Nov pending for high-pirivu active families.
2. Security
- No policy changes. Audit triggers add audit_log rows automatically.
*/

INSERT INTO donations (masjid_id, family_id, donor_name, receipt_no, amount, fund, payment_mode, donated_at, notes)
SELECT '00000000-0000-0000-0000-000000000001', fa.id, d.donor, d.receipt, d.amt, d.fund, d.mode, d.dt::date, d.notes
FROM (VALUES
  ('Alhaj M. Abdul Rahman', 'MZN-0001', 25000, 'Construction', 'Bank Transfer', '2025-07-05', 'Construction fund pledge Q3'),
  ('Alhaj M. Abdul Rahman', 'MZN-0002', 11000, 'Zakat', 'Cash', '2025-07-15', 'Zakat for Ramadan distribution'),
  ('U. Sulaiman Sait', 'MZN-0003', 51000, 'Construction', 'Bank Transfer', '2025-07-22', 'Annual construction pledge'),
  ('S. Mohamed Yusuf', 'MZN-0004', 5000, 'General', 'UPI', '2025-08-02', 'Masjid maintenance'),
  ('K. Fakruddin', 'MZN-0005', 7500, 'Sadaqah', 'Cash', '2025-08-08', 'Sadaqah for poor families'),
  ('Alhaj M. Abdul Rahman', 'MZN-0006', 15000, 'Fitra', 'UPI', '2025-08-18', 'Fitra collection'),
  ('B. Mueenuddin', 'MZN-0007', 12000, 'Construction', 'Bank Transfer', '2025-08-25', 'Wall repair donation'),
  ('F. Sadiq Batcha', 'MZN-0008', 3000, 'General', 'Cash', '2025-09-01', 'General donation'),
  ('I. Yaqoob Sait', 'MZN-0009', 22000, 'Construction', 'Bank Transfer', '2025-09-09', 'New wuzu khana construction'),
  ('V. Najumudeen', 'MZN-0010', 4000, 'Zakat', 'UPI', '2025-09-15', 'Zakat fund'),
  ('U. Sulaiman Sait', 'MZN-0011', 8000, 'Sadaqah', 'Card', '2025-09-22', 'Sadaqah - water cooler'),
  ('Y. Abdul Qadir', 'MZN-0012', 6000, 'General', 'Cash', '2025-09-28', 'General donation'),
  ('Alhaj M. Abdul Rahman', 'MZN-0013', 30000, 'Construction', 'Bank Transfer', '2025-10-03', 'Q4 pledge'),
  ('N. Sheikh Abdullah', 'MZN-0014', 5000, 'General', 'UPI', '2025-10-11', 'General donation'),
  ('H. Abdul Wahab', 'MZN-0015', 7000, 'Zakat', 'Cash', '2025-10-19', 'Zakat'),
  ('R. Abdul Majeed', 'MZN-0016', 2500, 'Sadaqah', 'UPI', '2025-10-26', 'Sadaqah'),
  ('P. Jalaludeen', 'MZN-0017', 9000, 'Construction', 'UPI', '2025-11-02', 'Construction'),
  ('Z. Mohamed Hanifa', 'MZN-0018', 3500, 'General', 'Cash', '2025-11-08', 'General donation'),
  ('A. Kasim Mydeen', 'MZN-0019', 14000, 'Fitra', 'Bank Transfer', '2025-11-14', 'Fitra'),
  ('K. Fakruddin', 'MZN-0020', 5000, 'Sadaqah', 'Cash', '2025-11-21', 'Sadaqah for madrasah children'),
  ('T. Hussain Basha', 'MZN-0021', 2000, 'General', 'UPI', '2025-11-28', 'General donation'),
  ('I. Yaqoob Sait', 'MZN-0022', 18000, 'Construction', 'Bank Transfer', '2025-12-01', 'December construction pledge'),
  ('Alhaj M. Abdul Rahman', 'MZN-0023', 12000, 'Zakat', 'Cash', '2025-12-05', 'Winter zakat collection'),
  ('S. Mohamed Yusuf', 'MZN-0024', 4500, 'Sadaqah', 'UPI', '2025-12-09', 'Blanket distribution sadaqah'),
  ('U. Sulaiman Sait', 'MZN-0025', 26000, 'Construction', 'Bank Transfer', '2025-12-12', 'December pledge'),
  ('B. Mueenuddin', 'MZN-0026', 6500, 'General', 'Cash', '2025-12-14', 'General donation'),
  ('V. Najumudeen', 'MZN-0027', 3000, 'Zakat', 'UPI', '2025-12-15', 'Zakat'),
  ('F. Sadiq Batcha', 'MZN-0028', 8500, 'Fitra', 'UPI', '2025-12-16', 'Fitra'),
  ('G. Abdul Salaam', 'MZN-0029', 2200, 'General', 'Cash', '2025-12-17', 'General donation'),
  ('Y. Abdul Qadir', 'MZN-0030', 5500, 'Sadaqah', 'Cash', '2025-12-18', 'Sadaqah')
) AS d(donor, receipt, amt, fund, mode, dt, notes)
JOIN families fa ON fa.head_name = d.donor;

INSERT INTO expenses (masjid_id, category, fund, vendor_name, amount, payment_mode, spent_at, notes)
SELECT '00000000-0000-0000-0000-000000000001', d.cat, d.fund, d.vendor, d.amt, d.mode, d.dt::date, d.notes
FROM (VALUES
  ('Electricity', 'General', 'TNEB - Triplicane Section', 8500, 'Bank Transfer', '2025-07-10', 'Monthly electricity bill'),
  ('Water', 'General', 'Chennai Metro Water', 2400, 'Cash', '2025-07-12', 'Water tanker and bill'),
  ('Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-07-31', 'July salary'),
  ('Maintenance', 'General', 'Sultan Traders', 4200, 'Cash', '2025-08-05', 'Cleaning supplies'),
  ('Electricity', 'General', 'TNEB - Triplicane Section', 9200, 'Bank Transfer', '2025-08-10', 'Monthly electricity bill'),
  ('Repairs', 'General', 'Feroz Electricals', 6800, 'UPI', '2025-08-14', 'Ceiling fan repairs'),
  ('Imam/Muezzin Salary', 'General', 'Muezzin Ibrahim', 10000, 'Cash', '2025-08-31', 'August salary'),
  ('Water', 'General', 'Chennai Metro Water', 2600, 'Cash', '2025-09-08', 'Water bill'),
  ('Electricity', 'General', 'TNEB - Triplicane Section', 8800, 'Bank Transfer', '2025-09-11', 'Monthly electricity bill'),
  ('Maintenance', 'General', 'Sultan Traders', 3800, 'Cash', '2025-09-15', 'Carpet and mats'),
  ('Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-09-30', 'September salary'),
  ('Miscellaneous', 'General', 'Local Print Shop', 1200, 'Cash', '2025-10-04', 'Notice printing'),
  ('Electricity', 'General', 'TNEB - Triplicane Section', 9500, 'Bank Transfer', '2025-10-09', 'Monthly electricity bill'),
  ('Repairs', 'General', 'Feroz Electricals', 14500, 'UPI', '2025-10-18', 'Sound system repair'),
  ('Imam/Muezzin Salary', 'General', 'Muezzin Ibrahim', 10000, 'Cash', '2025-10-31', 'October salary'),
  ('Water', 'General', 'Chennai Metro Water', 2500, 'Cash', '2025-11-07', 'Water bill'),
  ('Electricity', 'General', 'TNEB - Triplicane Section', 9800, 'Bank Transfer', '2025-11-10', 'Monthly electricity bill'),
  ('Maintenance', 'General', 'Sultan Traders', 4500, 'Cash', '2025-11-14', 'Winter carpet replacement'),
  ('Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-11-30', 'November salary'),
  ('Miscellaneous', 'General', 'Sundaram Paints', 7600, 'UPI', '2025-12-03', 'Gate painting'),
  ('Electricity', 'General', 'TNEB - Triplicane Section', 10200, 'Bank Transfer', '2025-12-09', 'Monthly electricity bill'),
  ('Water', 'General', 'Chennai Metro Water', 2800, 'Cash', '2025-12-11', 'Water bill'),
  ('Imam/Muezzin Salary', 'General', 'Imam Abdul Sattar', 15000, 'Cash', '2025-12-15', 'December advance'),
  ('Repairs', 'General', 'Coolfix Services', 5400, 'UPI', '2025-12-16', 'Water motor repair')
) AS d(cat, fund, vendor, amt, mode, dt, notes);

INSERT INTO dues (masjid_id, family_id, year, month, amount, status, payment_mode, paid_at)
SELECT
  fa.masjid_id,
  fa.id,
  2025,
  m.m,
  fa.monthly_pirivu,
  CASE WHEN m.m = 12 THEN 'Pending'
       WHEN m.m = 11 AND fa.status = 'Active' AND fa.monthly_pirivu > 400 THEN 'Pending'
       ELSE 'Paid' END,
  CASE WHEN m.m = 12 THEN NULL
       WHEN m.m = 11 AND fa.status = 'Active' AND fa.monthly_pirivu > 400 THEN NULL
       ELSE 'Cash' END,
  CASE WHEN m.m = 12 THEN NULL
       WHEN m.m = 11 AND fa.status = 'Active' AND fa.monthly_pirivu > 400 THEN NULL
       ELSE make_date(2025, m.m, 5) END
FROM families fa
CROSS JOIN (SELECT generate_series(1, 12) AS m) m;
