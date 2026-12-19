/*
# Align audit_logs action check with app vocabulary

1. Changes
- Replaces audit_logs_action_check so action allows 'CREATE' (used by the
  app and viewer) instead of 'INSERT'. Existing rows are unaffected.
2. Security
- No policy changes.
*/

ALTER TABLE audit_logs DROP CONSTRAINT audit_logs_action_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_action_check
  CHECK (action IN ('CREATE','UPDATE','DELETE'));
