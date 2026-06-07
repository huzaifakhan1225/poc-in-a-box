-- Migration 016: Add phone to leads table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone TEXT;
