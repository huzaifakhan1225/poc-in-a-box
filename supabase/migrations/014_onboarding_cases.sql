-- Migration 014: Shared onboarding cases and delegation tables

CREATE TABLE IF NOT EXISTS onboarding_cases (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id        UUID        NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  sponsor_lead_id  UUID        NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  company_name     TEXT,
  status           TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'delegated', 'technical_pending', 'ready', 'completed')),
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  completed_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS onboarding_case_participants (
  id             UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id        UUID        NOT NULL REFERENCES onboarding_cases(id) ON DELETE CASCADE,
  lead_id        UUID        REFERENCES leads(id) ON DELETE CASCADE,
  role           TEXT        NOT NULL CHECK (role IN ('executive', 'technical_contributor')),
  invited_email  TEXT        NOT NULL,
  invited_name   TEXT,
  status         TEXT        NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'accepted', 'in_progress', 'completed')),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  accepted_at    TIMESTAMPTZ,
  completed_at   TIMESTAMPTZ,
  CONSTRAINT unique_case_email UNIQUE (case_id, invited_email)
);

CREATE TABLE IF NOT EXISTS onboarding_invites (
  id                  UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id             UUID        NOT NULL REFERENCES onboarding_cases(id) ON DELETE CASCADE,
  invited_by_lead_id  UUID        NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  invited_email       TEXT        NOT NULL,
  invited_role        TEXT        NOT NULL CHECK (invited_role IN ('executive', 'technical_contributor')),
  token               TEXT        UNIQUE NOT NULL,
  expires_at          TIMESTAMPTZ NOT NULL,
  accepted_at         TIMESTAMPTZ,
  revoked_at          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_case_responses (
  id              UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id         UUID        NOT NULL REFERENCES onboarding_cases(id) ON DELETE CASCADE,
  participant_id  UUID        NOT NULL REFERENCES onboarding_case_participants(id) ON DELETE CASCADE,
  section         TEXT        NOT NULL CHECK (section IN ('business', 'technical', 'shared')),
  step_index      INTEGER     NOT NULL,
  field_id        TEXT        NOT NULL,
  value           JSONB       NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT onboarding_case_responses_unique UNIQUE (case_id, step_index, field_id)
);

-- Enable RLS
ALTER TABLE onboarding_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_case_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_case_responses ENABLE ROW LEVEL SECURITY;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_onboarding_cases_tenant_id ON onboarding_cases(tenant_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_cases_sponsor_lead_id ON onboarding_cases(sponsor_lead_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_case_participants_case_id ON onboarding_case_participants(case_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_case_participants_lead_id ON onboarding_case_participants(lead_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_invites_token ON onboarding_invites(token);
CREATE INDEX IF NOT EXISTS idx_onboarding_case_responses_case_id ON onboarding_case_responses(case_id);
