-- Enable Row-Level Security on all public tables.
-- The app uses the service_role key server-side, which bypasses RLS,
-- so no existing functionality is affected. Anon/public access is
-- blocked by default (no permissive policies added).

ALTER TABLE leads                ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants              ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins               ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_options   ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config           ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_flows     ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_email_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_tenant_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE journey_assignments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE journey_responses    ENABLE ROW LEVEL SECURITY;
