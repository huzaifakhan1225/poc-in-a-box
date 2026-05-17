ALTER TABLE admins ADD COLUMN IF NOT EXISTS reset_token TEXT;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_reset_token
  ON admins (reset_token)
  WHERE reset_token IS NOT NULL;
