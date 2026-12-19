/*
# Fix audit trigger: use to_json for dynamic field access

1. Changes
- fn_log_audit_change now reads fields via to_json(NEW/OLD) so the same
  trigger works on tables with different columns (donations.donor_name vs
  expenses.vendor_name).
2. Security
- No policy changes.
*/

CREATE OR REPLACE FUNCTION fn_log_audit_change() RETURNS trigger AS $$
DECLARE
  j jsonb;
  rec_id uuid;
  rec_masjid uuid;
  who text;
  amt text;
  verb text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    j := to_json(OLD);
    verb := 'Deleted ';
  ELSE
    j := to_json(NEW);
    verb := CASE WHEN TG_OP = 'INSERT' THEN 'Created ' ELSE 'Updated ' END;
  END IF;

  rec_id := (j->>'id')::uuid;
  rec_masjid := (j->>'masjid_id')::uuid;
  who := COALESCE(j->>'donor_name', j->>'vendor_name', 'record');
  amt := COALESCE(j->>'amount', '?');

  INSERT INTO audit_logs (masjid_id, user_role, action, module, summary, record_id)
  VALUES (rec_masjid, 'Committee', TG_OP, TG_TABLE_NAME, verb || who || ' (₹' || amt || ')', rec_id);

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
