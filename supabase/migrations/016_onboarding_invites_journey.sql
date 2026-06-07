-- Migration 016: Link onboarding invites to journey assignments

ALTER TABLE onboarding_invites
  ADD COLUMN IF NOT EXISTS journey_id UUID REFERENCES onboarding_flows(id);
