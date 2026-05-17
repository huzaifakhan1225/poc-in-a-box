-- Migration 012: Soft delete for onboarding_flows

ALTER TABLE onboarding_flows
  ADD COLUMN IF NOT EXISTS is_deleted INTEGER NOT NULL DEFAULT 0;

-- Replace the unique index so deleted journeys don't block name reuse
DROP INDEX IF EXISTS onboarding_flows_tenant_name;

CREATE UNIQUE INDEX IF NOT EXISTS onboarding_flows_tenant_name_active
  ON onboarding_flows (tenant_id, name)
  WHERE is_deleted = 0;
