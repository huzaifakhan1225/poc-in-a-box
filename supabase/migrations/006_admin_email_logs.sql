-- Migration 006: Admin email logs table
-- Tracks all outbound emails triggered for admin accounts (e.g. welcome emails)

CREATE TABLE IF NOT EXISTS admin_email_logs (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id        UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  recipient_email  TEXT        NOT NULL,
  email_type       TEXT        NOT NULL,          -- e.g. 'welcome'
  email_content    TEXT,                          -- rendered HTML sent
  status           TEXT        NOT NULL DEFAULT 'sent',  -- 'sent' | 'failed'
  error_message    TEXT,                          -- populated on failure
  sent_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_email_logs_tenant_id ON admin_email_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_admin_email_logs_recipient  ON admin_email_logs(recipient_email);
