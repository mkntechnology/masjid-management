/*
# Audit trigger: map INSERT action to CREATE for the audit_logs constraint

1. Changes
- fn_log_audit_change now translates TG_OP 'INSERT' to 'CREATE' so rows
  satisfy the audit_logs_action_check ('CREATE','UPDATE','DELETE').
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
  act text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    j := to_json(OLD);
    verb := 'Deleted ';
    act := 'DELETE';
  ELSE
    j := to_json(NEW);
    verb := CASE WHEN TG_OP = 'INSERT' THEN 'Created ' ELSE 'Updated ' END;
    act := CASE WHEN TG_OP = 'INSERT' THEN 'CREATE' ELSE 'UPDATE' END;
  END IF;

  rec_id := (j->>'id')::uuid;
  rec_masjid := (j->>'masjid_id')::uuid;
  who := COALESCE(j->>'donor_name', j->>'vendor_name', 'record');
  amt := COALESCE(j->>'amount', '?');

  INSERT INTO audit_logs (masjid_id, user_role, action, module, summary, record_id)
  VALUES (rec_masjid, 'Committee', act, TG_TABLE_NAME, verb || who || ' (₹' || amt || ')', rec_id);

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
