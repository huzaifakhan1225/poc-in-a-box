-- Migration 002: Add email_content column to leads table

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS email_content TEXT;
