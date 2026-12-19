/*
# Masjid Management - Core Schema

1. New Tables (all include masjid_id for future multi-masjid support)
- `masajid` - masjid profile/settings (name, address, phone, currency, receipt prefix, hijri offset)
- `families` - Jamath family registry (head of family, house, street, phone, monthly Pirivu, status)
- `family_members` - dependents/members of each family
- `donations` - donation receipts (fund-tagged, payment mode, auto receipt no)
- `expenses` - expense entries (category, fund source, vendor, payment mode)
- `dues` - monthly Pirivu/Chanda per family (paid/pending per month/year)
- `staff` - masjid staff (Imam, Muezzin, Ustad, Cleaner) with monthly salary
- `staff_attendance` - daily staff attendance (Present/Absent/Leave)
- `salary_payments` - monthly salary payments to staff
- `madrasah_students` - student admissions with batch and monthly fee
- `madrasah_attendance` - daily student attendance
- `madrasah_payments` - monthly student fee payments
- `assets` - masjid assets (AC, sound system, generator, motor)
- `maintenance_logs` - maintenance history per asset
- `hall_bookings` - hall booking records for functions
- `rentals` - Waqf/rental shop tenants and monthly rent
- `prayer_times` - daily 5 waqt Adhan/Iqamah, sunrise, Jumu'ah timings
- `special_schedules` - Ramadan (Sehri/Iftar) and Eid schedules
- `announcements` - TV display ticker announcements
- `audit_logs` - who created/edited/deleted records (auto-filled by triggers)
2. Security
- RLS enabled on every table.
- Single-tenant, no sign-in: policies `TO anon, authenticated` allow CRUD (intentionally shared data).
- Explicit GRANTs to anon, authenticated (and service_role) on all tables.
- Audit trigger function `fn_log_audit_change()` writes audit_logs on financial table changes.
*/

CREATE TABLE IF NOT EXISTS masajid (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  phone text,
  logo_url text,
  currency text NOT NULL DEFAULT 'INR',
  receipt_prefix text NOT NULL DEFAULT 'MZ',
  hijri_offset int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  head_name text NOT NULL,
  house_number text NOT NULL,
  street_area text NOT NULL,
  phone text,
  monthly_pirivu numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Moved/Transferred','Non-Resident')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name text NOT NULL,
  relation text NOT NULL,
  age int,
  gender text
);

CREATE TABLE IF NOT EXISTS donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  family_id uuid REFERENCES families(id) ON DELETE SET NULL,
  donor_name text NOT NULL,
  receipt_no text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  fund text NOT NULL CHECK (fund IN ('General','Zakat','Sadaqah','Fitra','Construction')),
  payment_mode text NOT NULL CHECK (payment_mode IN ('Cash','UPI','Bank Transfer','Card')),
  donated_at date NOT NULL DEFAULT CURRENT_DATE,
  notes text
);

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('Electricity','Water','Maintenance','Imam/Muezzin Salary','Repairs','Miscellaneous')),
  fund text NOT NULL CHECK (fund IN ('General','Zakat','Sadaqah','Fitra','Construction')),
  vendor_name text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  payment_mode text NOT NULL CHECK (payment_mode IN ('Cash','UPI','Bank Transfer','Card')),
  spent_at date NOT NULL DEFAULT CURRENT_DATE,
  notes text
);

CREATE TABLE IF NOT EXISTS dues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  year int NOT NULL,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Paid','Pending')),
  payment_mode text,
  paid_at date
);

CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('Imam','Muezzin','Ustad','Cleaner')),
  phone text,
  monthly_salary numeric(12,2) NOT NULL DEFAULT 0,
  joined_at date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS staff_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'Present' CHECK (status IN ('Present','Absent','Leave'))
);

CREATE TABLE IF NOT EXISTS salary_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  year int NOT NULL,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_mode text NOT NULL DEFAULT 'Cash',
  paid_at date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS madrasah_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  name text NOT NULL,
  guardian_name text,
  batch text NOT NULL,
  monthly_fee numeric(12,2) NOT NULL DEFAULT 0,
  admitted_at date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS madrasah_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES madrasah_students(id) ON DELETE CASCADE,
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  present boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS madrasah_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES madrasah_students(id) ON DELETE CASCADE,
  year int NOT NULL,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  paid_at date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('AC','Mic/Sound System','Generator','Water Motor','Other')),
  condition text NOT NULL DEFAULT 'Good' CHECK (condition IN ('Good','Needs Repair','Out of Service')),
  purchased_at date
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  description text NOT NULL,
  cost numeric(12,2) NOT NULL DEFAULT 0,
  vendor text,
  logged_at date NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS hall_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  event_name text NOT NULL,
  booked_by text NOT NULL,
  booking_date date NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed','Completed','Cancelled'))
);

CREATE TABLE IF NOT EXISTS rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  shop_name text NOT NULL,
  tenant_name text NOT NULL,
  monthly_rent numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Occupied' CHECK (status IN ('Occupied','Vacant'))
);

CREATE TABLE IF NOT EXISTS prayer_times (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  prayer text NOT NULL,
  kind text NOT NULL DEFAULT 'waqt' CHECK (kind IN ('waqt','sunrise','jumah')),
  adhan time NOT NULL,
  iqamah time,
  sort int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS special_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('Ramadan','Eid')),
  label text NOT NULL,
  time_value text NOT NULL,
  sort int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid NOT NULL REFERENCES masajid(id) ON DELETE CASCADE,
  text text NOT NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  masjid_id uuid,
  user_role text NOT NULL DEFAULT 'Committee',
  action text NOT NULL CHECK (action IN ('CREATE','UPDATE','DELETE')),
  module text NOT NULL,
  summary text NOT NULL,
  record_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_families_masjid ON families(masjid_id);
CREATE INDEX IF NOT EXISTS idx_donations_masjid_date ON donations(masjid_id, donated_at);
CREATE INDEX IF NOT EXISTS idx_expenses_masjid_date ON expenses(masjid_id, spent_at);
CREATE INDEX IF NOT EXISTS idx_dues_family ON dues(family_id, year, month);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

-- RLS on every table
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['masajid','families','family_members','donations','expenses','dues','staff','staff_attendance','salary_payments','madrasah_students','madrasah_attendance','madrasah_payments','assets','maintenance_logs','hall_bookings','rentals','prayer_times','special_schedules','announcements','audit_logs']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS "%s_select" ON %I', t, t);
    EXECUTE format('CREATE POLICY "%s_select" ON %I FOR SELECT TO anon, authenticated USING (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%s_insert" ON %I', t, t);
    EXECUTE format('CREATE POLICY "%s_insert" ON %I FOR INSERT TO anon, authenticated WITH CHECK (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%s_update" ON %I', t, t);
    EXECUTE format('CREATE POLICY "%s_update" ON %I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "%s_delete" ON %I', t, t);
    EXECUTE format('CREATE POLICY "%s_delete" ON %I FOR DELETE TO anon, authenticated USING (true);', t, t);
  END LOOP;
END $$;

-- Explicit grants for the Data API (CRUD on all tables)
GRANT SELECT, INSERT, UPDATE, DELETE ON masajid, families, family_members, donations, expenses, dues, staff, staff_attendance, salary_payments, madrasah_students, madrasah_attendance, madrasah_payments, assets, maintenance_logs, hall_bookings, rentals, prayer_times, special_schedules, announcements, audit_logs TO anon, authenticated, service_role;

-- Audit logging for financial records
CREATE OR REPLACE FUNCTION fn_log_audit_change() RETURNS trigger AS $$
DECLARE
  rec_id uuid;
  rec_masjid uuid;
  summary_text text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    rec_id := OLD.id;
    rec_masjid := OLD.masjid_id;
    summary_text := 'Deleted ' || COALESCE(OLD.donor_name, OLD.vendor_name, 'record #' || OLD.id::text) || ' (₹' || COALESCE(OLD.amount::text, '?') || ')';
  ELSE
    rec_id := NEW.id;
    rec_masjid := NEW.masjid_id;
    summary_text := (CASE WHEN TG_OP = 'INSERT' THEN 'Created ' ELSE 'Updated ' END) || COALESCE(NEW.donor_name, NEW.vendor_name, 'record #' || NEW.id::text) || ' (₹' || COALESCE(NEW.amount::text, '?') || ')';
  END IF;

  INSERT INTO audit_logs (masjid_id, user_role, action, module, summary, record_id)
  VALUES (rec_masjid, 'Committee', TG_OP, TG_TABLE_NAME, summary_text, rec_id);

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_donations ON donations;
CREATE TRIGGER trg_audit_donations AFTER INSERT OR UPDATE OR DELETE ON donations
FOR EACH ROW EXECUTE FUNCTION fn_log_audit_change();

DROP TRIGGER IF EXISTS trg_audit_expenses ON expenses;
CREATE TRIGGER trg_audit_expenses AFTER INSERT OR UPDATE OR DELETE ON expenses
FOR EACH ROW EXECUTE FUNCTION fn_log_audit_change();
