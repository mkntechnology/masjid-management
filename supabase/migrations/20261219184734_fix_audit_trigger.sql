/*
# Fix audit trigger function to be table-aware

1. Changes
- Replaces fn_log_audit_change with a version that reads donor_name for
  donations and vendor_name for expenses instead of assuming both columns
  exist on every table.
2. Security
- No policy changes.
*/

CREATE OR REPLACE FUNCTION fn_log_audit_change() RETURNS trigger AS $$
DECLARE
  rec_id uuid;
  rec_masjid uuid;
  who text;
  amt text;
  verb text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    rec_id := OLD.id;
    rec_masjid := OLD.masjid_id;
    verb := 'Deleted ';
    who := CASE WHEN TG_TABLE_NAME = 'donations' THEN OLD.donor_name ELSE OLD.vendor_name END;
    amt := OLD.amount::text;
  ELSE
    rec_id := NEW.id;
    rec_masjid := NEW.masjid_id;
    verb := CASE WHEN TG_OP = 'INSERT' THEN 'Created ' ELSE 'Updated ' END;
    who := CASE WHEN TG_TABLE_NAME = 'donations' THEN NEW.donor_name ELSE NEW.vendor_name END;
    amt := NEW.amount::text;
  END IF;

  INSERT INTO audit_logs (masjid_id, user_role, action, module, summary, record_id)
  VALUES (
    rec_masjid,
    'Committee',
    TG_OP,
    TG_TABLE_NAME,
    verb || COALESCE(who, 'record') || ' (₹' || COALESCE(amt, '?') || ')',
    rec_id
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
