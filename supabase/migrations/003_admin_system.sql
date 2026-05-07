-- Migration 003: Admin system, configurable questions, and app config
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS admins (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  email         TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_questions (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  question      TEXT        NOT NULL,
  subtitle      TEXT        NOT NULL DEFAULT '',
  icon_name     TEXT        NOT NULL DEFAULT 'HelpCircle',
  display_order INTEGER     NOT NULL DEFAULT 0,
  enabled       BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS onboarding_options (
  id            UUID    DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id   UUID    NOT NULL REFERENCES onboarding_questions(id) ON DELETE CASCADE,
  value         TEXT    NOT NULL,
  label         TEXT    NOT NULL,
  description   TEXT    NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_config (
  key        TEXT        PRIMARY KEY,
  value      JSONB       NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default config values
INSERT INTO app_config (key, value) VALUES
  ('theme', '{
    "primaryColor": "#2563eb",
    "primaryMidColor": "#3b82f6",
    "primaryLightColor": "#60a5fa",
    "secondaryColor": "#0ea5e9"
  }'),
  ('loading_messages', '[
    "Generating your environment...",
    "Importing threat intelligence...",
    "Mapping compliance controls...",
    "Correlating industry incidents...",
    "Finalizing your sandbox..."
  ]'),
  ('user_journey', '{
    "showLoadingScreen": true,
    "loadingDuration": 4800,
    "skipOnboarding": false
  }'),
  ('dashboard_config', '{
    "tabs": [
      {"id": "threats",    "label": "Threat Center",      "enabled": true},
      {"id": "compliance", "label": "Compliance Center",  "enabled": true},
      {"id": "executive",  "label": "Executive View",     "enabled": true},
      {"id": "automation", "label": "Automation",         "enabled": true}
    ],
    "showWelcomeBanner": true,
    "showMetricCards": true,
    "actionsBeforeModal": 2,
    "secondsBeforeModal": 60
  }'),
  ('conversion_modal', '{
    "title": "Ready to see this with your real environment?",
    "subtitle": "Connect your actual systems and get a live security posture assessment — not a sandbox, your real data.",
    "features": [
      "M365 / Azure AD integration",
      "AWS / GCP cloud visibility",
      "NCA & SAMA compliance mapping",
      "Live AI threat correlation"
    ],
    "primaryCta": "Connect My Systems",
    "secondaryCta": "Book Expert Walkthrough",
    "footerNote": "Takes under 5 minutes · No agents required"
  }')
ON CONFLICT (key) DO NOTHING;
