/*
# Seed core data: masjid profile, families, members

1. Inserts
- Masjid profile 'Masjid-e-Noor' with fixed uuid.
- 20 Tamil Nadu families with members.
2. Security
- No policy changes.
*/

INSERT INTO masajid (id, name, address, phone, currency, receipt_prefix)
VALUES ('00000000-0000-0000-0000-000000000001', 'Masjid-e-Noor', '12, Big Mosque Street, Triplicane, Chennai - 600005', '+91 44 2856 1234', 'INR', 'MZN')
ON CONFLICT (id) DO NOTHING;

INSERT INTO families (masjid_id, head_name, house_number, street_area, phone, monthly_pirivu, status)
SELECT '00000000-0000-0000-0000-000000000001', d.head_name, d.house_number, d.street_area, d.phone, d.pirivu, d.status
FROM (VALUES
  ('Alhaj M. Abdul Rahman', '1/1', 'Big Mosque Street, Triplicane', '+91 98400 11111', 500, 'Active'),
  ('S. Mohamed Yusuf', '1/4', 'Big Mosque Street, Triplicane', '+91 98400 11112', 300, 'Active'),
  ('H. Abdul Wahab', '2/7', 'Quaid-e-Millet Road, Triplicane', '+91 98400 11113', 250, 'Active'),
  ('K. Fakruddin', '3/12', 'Pycrofts Road, Royapettah', '+91 98400 11114', 400, 'Active'),
  ('M. Syed Ibrahim', '4/3', 'Walaja Badusha Street, Triplicane', '+91 98400 11115', 200, 'Active'),
  ('A. Kasim Mydeen', '5/8', 'Ratlam Street, Egmore', '+91 98400 11116', 350, 'Active'),
  ('N. Sheikh Abdullah', '6/2', 'Anderson Street, Parrys', '+91 98400 11117', 300, 'Active'),
  ('U. Sulaiman Sait', '7/5', 'Mint Street, Sowcarpet', '+91 98400 11118', 600, 'Active'),
  ('R. Abdul Majeed', '8/9', 'Armenian Street, George Town', '+91 98400 11119', 250, 'Active'),
  ('J. Mohammed Ali', '9/6', 'Mannadi, George Town', '+91 98400 11120', 300, 'Non-Resident'),
  ('T. Hussain Basha', '10/2', 'Royapettah High Road, Royapettah', '+91 98400 11121', 200, 'Active'),
  ('S. Amiruddin', '11/4', 'Royapettah High Road, Royapettah', '+91 98400 11122', 250, 'Moved/Transferred'),
  ('V. Najumudeen', '12/7', 'Westcott Road, Royapettah', '+91 98400 11123', 300, 'Active'),
  ('B. Mueenuddin', '13/3', 'Peters Road, Royapettah', '+91 98400 11124', 450, 'Active'),
  ('Y. Abdul Qadir', '14/1', 'Bazaar Street, Mylapore', '+91 98400 11125', 300, 'Active'),
  ('Z. Mohamed Hanifa', '15/6', 'Bazaar Street, Mylapore', '+91 98400 11126', 250, 'Active'),
  ('F. Sadiq Batcha', '16/8', 'Kutchery Road, Mylapore', '+91 98400 11127', 350, 'Active'),
  ('G. Abdul Salaam', '17/5', 'Luz Corner, Mylapore', '+91 98400 11128', 200, 'Active'),
  ('P. Jalaludeen', '18/9', 'San Thome High Road, San Thome', '+91 98400 11129', 300, 'Active'),
  ('I. Yaqoob Sait', '19/2', 'San Thome High Road, San Thome', '+91 98400 11130', 500, 'Active')
) AS d(head_name, house_number, street_area, phone, pirivu, status);

INSERT INTO family_members (family_id, name, relation, age, gender)
SELECT fa.id, d.mname, d.relation, d.age, d.gender
FROM (VALUES
  ('Alhaj M. Abdul Rahman', 'Bibi Jan Begum', 'Wife', 58, 'F'),
  ('Alhaj M. Abdul Rahman', 'M. Abdul Vahab', 'Son', 32, 'M'),
  ('Alhaj M. Abdul Rahman', 'Ayesha Begum', 'Daughter', 27, 'F'),
  ('S. Mohamed Yusuf', 'Shahida Begum', 'Wife', 45, 'F'),
  ('S. Mohamed Yusuf', 'S. Ahmed Fazil', 'Son', 19, 'M'),
  ('S. Mohamed Yusuf', 'S. Fatima Noor', 'Daughter', 15, 'F'),
  ('H. Abdul Wahab', 'Rahmath Unissa', 'Wife', 52, 'F'),
  ('H. Abdul Wahab', 'H. Abdul Raheem', 'Son', 24, 'M'),
  ('K. Fakruddin', 'Naseem Banu', 'Wife', 48, 'F'),
  ('K. Fakruddin', 'K. Mohammed Ilyas', 'Son', 21, 'M'),
  ('K. Fakruddin', 'K. Sana Fakruddin', 'Daughter', 17, 'F'),
  ('M. Syed Ibrahim', 'Aysha Syed', 'Wife', 41, 'F'),
  ('A. Kasim Mydeen', 'Fathima Mydeen', 'Wife', 44, 'F'),
  ('A. Kasim Mydeen', 'A. Mohammed Thameem', 'Son', 18, 'M'),
  ('N. Sheikh Abdullah', 'Rabiyathul Begum', 'Wife', 55, 'F'),
  ('N. Sheikh Abdullah', 'N. Abdul Khader', 'Son', 28, 'M'),
  ('U. Sulaiman Sait', 'Zohra Sait', 'Wife', 50, 'F'),
  ('U. Sulaiman Sait', 'U. Salman Sait', 'Son', 22, 'M'),
  ('U. Sulaiman Sait', 'U. Ayesha Sait', 'Daughter', 19, 'F'),
  ('R. Abdul Majeed', 'Mumtaz Begum', 'Wife', 46, 'F'),
  ('J. Mohammed Ali', 'Nazia Ali', 'Wife', 42, 'F'),
  ('J. Mohammed Ali', 'J. Abu Bakr', 'Son', 16, 'M'),
  ('T. Hussain Basha', 'Sharmeem Basha', 'Wife', 39, 'F'),
  ('T. Hussain Basha', 'T. Huzaifa Basha', 'Son', 12, 'M'),
  ('V. Najumudeen', 'Rahmath Najumudeen', 'Wife', 47, 'F'),
  ('B. Mueenuddin', 'Saira Mueenuddin', 'Wife', 43, 'F'),
  ('B. Mueenuddin', 'B. Abdullah Mueen', 'Son', 17, 'M'),
  ('B. Mueenuddin', 'B. Mariyam', 'Daughter', 13, 'F'),
  ('Y. Abdul Qadir', 'Hajira Abdul Qadir', 'Wife', 49, 'F'),
  ('Z. Mohamed Hanifa', 'Bilkis Hanifa', 'Wife', 45, 'F'),
  ('Z. Mohamed Hanifa', 'Z. Ilyas Hanifa', 'Son', 20, 'M'),
  ('F. Sadiq Batcha', 'Rukmani Batcha', 'Wife', 51, 'F'),
  ('G. Abdul Salaam', 'Aysha Salaam', 'Wife', 38, 'F'),
  ('G. Abdul Salaam', 'G. Mohammed Yasin', 'Son', 11, 'M'),
  ('P. Jalaludeen', 'Sheriffa Jalaludeen', 'Wife', 42, 'F'),
  ('P. Jalaludeen', 'P. Muhammad Sufiyan', 'Son', 14, 'M'),
  ('I. Yaqoob Sait', 'Sheeda Sait', 'Wife', 53, 'F'),
  ('I. Yaqoob Sait', 'I. Sulaiman Yaqoob', 'Son', 26, 'M')
) AS d(fhead, mname, relation, age, gender)
JOIN families fa ON fa.head_name = d.fhead;
