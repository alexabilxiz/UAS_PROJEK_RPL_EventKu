-- Install before enabling delivery. Existing rows stay available for the demo.
ALTER TABLE email_outbox ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS email_pending_idx ON email_outbox(created_at,id) WHERE sent_at IS NULL;
