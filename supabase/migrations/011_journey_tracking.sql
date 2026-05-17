CREATE TABLE IF NOT EXISTS journey_assignments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES tenants(id),
  lead_id          UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  journey_id       UUID NOT NULL REFERENCES onboarding_flows(id) ON DELETE CASCADE,
  sequence_order   INTEGER NOT NULL DEFAULT 1,
  assigned_at      TIMESTAMPTZ DEFAULT NOW(),
  started_at       TIMESTAMPTZ,
  completed_at     TIMESTAMPTZ,
  UNIQUE(lead_id, journey_id)
);

CREATE TABLE IF NOT EXISTS journey_responses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id),
  assignment_id   UUID NOT NULL REFERENCES journey_assignments(id) ON DELETE CASCADE,
  step_index      INTEGER NOT NULL,
  field_id        TEXT NOT NULL,
  value           JSONB,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(assignment_id, step_index, field_id)
);

CREATE INDEX IF NOT EXISTS idx_journey_assignments_lead     ON journey_assignments(lead_id);
CREATE INDEX IF NOT EXISTS idx_journey_assignments_journey  ON journey_assignments(journey_id);
CREATE INDEX IF NOT EXISTS idx_journey_assignments_tenant   ON journey_assignments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_journey_responses_assignment ON journey_responses(assignment_id);
