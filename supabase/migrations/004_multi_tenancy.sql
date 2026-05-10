-- Migration 004: Multi-tenancy
-- Adds a tenants table and scopes every domain table by tenant_id.
-- Safe to run on a fresh DB (after 001-003) or an existing DB with seeded rows.
-- Run once in DBeaver or Supabase SQL Editor.
--
-- ACTION REQUIRED: edit the INSERT below to use the slug/name for your first tenant.

-- ============================================================
-- 1. TENANTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  slug       TEXT        UNIQUE NOT NULL,
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed your first tenant — update slug/name before running
INSERT INTO tenants (slug, name)
VALUES ('cognna', 'Cognna')
ON CONFLICT (slug) DO NOTHING;


-- ============================================================
-- 2. LEADS  —  add tenant_id, unique(tenant_id, email)
-- ============================================================
ALTER TABLE leads ADD COLUMN IF NOT EXISTS tenant_id UUID;

UPDATE leads
SET tenant_id = (SELECT id FROM tenants ORDER BY created_at LIMIT 1)
WHERE tenant_id IS NULL;

ALTER TABLE leads ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_tenant_id_fkey;
ALTER TABLE leads ADD CONSTRAINT leads_tenant_id_fkey
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

-- Replace the old global unique-on-email with per-tenant uniqueness
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_email_key;
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_tenant_email_key;
ALTER TABLE leads ADD CONSTRAINT leads_tenant_email_key
  UNIQUE (tenant_id, email);


-- ============================================================
-- 3. ADMINS  —  add tenant_id + role_type, unique(tenant_id, email)
-- ============================================================
ALTER TABLE admins ADD COLUMN IF NOT EXISTS tenant_id UUID;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS role_type TEXT;

UPDATE admins
SET tenant_id = (SELECT id FROM tenants ORDER BY created_at LIMIT 1)
WHERE tenant_id IS NULL;

-- Existing admins (created via the seed endpoint) are owners
UPDATE admins SET role_type = 'owner' WHERE role_type IS NULL;

ALTER TABLE admins ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE admins ALTER COLUMN role_type SET NOT NULL;
ALTER TABLE admins ALTER COLUMN role_type SET DEFAULT 'viewer';

ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_tenant_id_fkey;
ALTER TABLE admins ADD CONSTRAINT admins_tenant_id_fkey
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

-- Replace global unique-on-email with per-tenant uniqueness
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_email_key;
ALTER TABLE admins DROP CONSTRAINT IF EXISTS admins_tenant_email_key;
ALTER TABLE admins ADD CONSTRAINT admins_tenant_email_key
  UNIQUE (tenant_id, email);


-- ============================================================
-- 4. ONBOARDING_QUESTIONS  —  add tenant_id
-- ============================================================
ALTER TABLE onboarding_questions ADD COLUMN IF NOT EXISTS tenant_id UUID;

UPDATE onboarding_questions
SET tenant_id = (SELECT id FROM tenants ORDER BY created_at LIMIT 1)
WHERE tenant_id IS NULL;

ALTER TABLE onboarding_questions ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE onboarding_questions DROP CONSTRAINT IF EXISTS onboarding_questions_tenant_id_fkey;
ALTER TABLE onboarding_questions ADD CONSTRAINT onboarding_questions_tenant_id_fkey
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;


-- ============================================================
-- 5. ONBOARDING_OPTIONS  —  add tenant_id
-- ============================================================
ALTER TABLE onboarding_options ADD COLUMN IF NOT EXISTS tenant_id UUID;

UPDATE onboarding_options
SET tenant_id = (SELECT id FROM tenants ORDER BY created_at LIMIT 1)
WHERE tenant_id IS NULL;

ALTER TABLE onboarding_options ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE onboarding_options DROP CONSTRAINT IF EXISTS onboarding_options_tenant_id_fkey;
ALTER TABLE onboarding_options ADD CONSTRAINT onboarding_options_tenant_id_fkey
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;


-- ============================================================
-- 6. APP_CONFIG  —  add tenant_id, rebuild PK as (tenant_id, key)
--    The old PK was single-column (key). The code now upserts on
--    conflict (tenant_id, key), so the composite PK is required.
-- ============================================================
ALTER TABLE app_config ADD COLUMN IF NOT EXISTS tenant_id UUID;

UPDATE app_config
SET tenant_id = (SELECT id FROM tenants ORDER BY created_at LIMIT 1)
WHERE tenant_id IS NULL;

ALTER TABLE app_config ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE app_config DROP CONSTRAINT IF EXISTS app_config_tenant_id_fkey;
ALTER TABLE app_config ADD CONSTRAINT app_config_tenant_id_fkey
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

-- Swap single-column PK (key) → composite PK (tenant_id, key)
ALTER TABLE app_config DROP CONSTRAINT IF EXISTS app_config_pkey;
ALTER TABLE app_config ADD CONSTRAINT app_config_pkey
  PRIMARY KEY (tenant_id, key);


-- ============================================================
-- 7. INDEXES for tenant-scoped lookups
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_leads_tenant_id      ON leads(tenant_id);
CREATE INDEX IF NOT EXISTS idx_admins_tenant_id     ON admins(tenant_id);
CREATE INDEX IF NOT EXISTS idx_questions_tenant_id  ON onboarding_questions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_options_tenant_id    ON onboarding_options(tenant_id);
CREATE INDEX IF NOT EXISTS idx_app_config_tenant_id ON app_config(tenant_id);
