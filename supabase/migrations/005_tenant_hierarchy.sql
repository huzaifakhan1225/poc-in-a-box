-- Migration 005: Tenant hierarchy
-- Adds tenant types (direct, agency, partner), parent-child relationships,
-- and partner → tenant access grants.
-- Run once after 004_multi_tenancy.sql.

-- ============================================================
-- 1. Extend tenants with type + parent
-- ============================================================
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'direct';
-- type: 'direct' | 'agency' | 'partner'

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS parent_tenant_id UUID
  REFERENCES tenants(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tenants_parent_id ON tenants(parent_tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenants_type      ON tenants(type);

-- ============================================================
-- 2. Partner → Tenant access grants (many-to-many)
--    A partner tenant can be granted access to demo many tenants.
-- ============================================================
CREATE TABLE IF NOT EXISTS partner_tenant_access (
  partner_tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  target_tenant_id  UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  granted_at        TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (partner_tenant_id, target_tenant_id)
);

CREATE INDEX IF NOT EXISTS idx_pta_partner ON partner_tenant_access(partner_tenant_id);
CREATE INDEX IF NOT EXISTS idx_pta_target  ON partner_tenant_access(target_tenant_id);
