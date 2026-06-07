-- Migration 015: Soft delete for leads

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS is_deleted INTEGER NOT NULL DEFAULT 0;
