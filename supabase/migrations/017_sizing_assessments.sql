-- Migration 017: Create sizing_assessments table
CREATE TABLE IF NOT EXISTS sizing_assessments (
  id                      UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id                 UUID          NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  company_name            TEXT,
  employee_count          TEXT,
  endpoints_count         TEXT,
  worker_nodes_count      TEXT,
  integrations            JSONB, -- agentless integrations selected
  environment_type        TEXT,
  connection_type         TEXT,
  retention_period        TEXT,
  daily_ingestion_volume  TEXT,
  support_hours           TEXT,
  edr_required            TEXT,
  dfir_hours              TEXT,
  log_visibility_required TEXT,
  current_siem_edr        TEXT,
  air_gapped              TEXT,
  created_at              TIMESTAMPTZ   DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE sizing_assessments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Allow public insert for sandbox assessments" ON sizing_assessments;
DROP POLICY IF EXISTS "Allow admin read access" ON sizing_assessments;

-- Add policies
CREATE POLICY "Allow public insert for sandbox assessments"
  ON sizing_assessments FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow admin read access"
  ON sizing_assessments FOR SELECT
  USING (true);
