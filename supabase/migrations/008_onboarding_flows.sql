-- Migration 008: Onboarding flow builder

CREATE TABLE IF NOT EXISTS onboarding_flows (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id  UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name       TEXT        NOT NULL DEFAULT 'Default Flow',
  steps      JSONB       NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS onboarding_flows_tenant_name
  ON onboarding_flows (tenant_id, name);
