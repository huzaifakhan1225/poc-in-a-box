-- Migration 001: Create leads table
-- Run this in Supabase SQL Editor or your DB client

CREATE TABLE IF NOT EXISTS leads (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  email            TEXT        UNIQUE NOT NULL,
  otp_sent_at      TIMESTAMPTZ,
  otp_verified_at  TIMESTAMPTZ,
  persona          TEXT,
  industry         TEXT,
  company_size     TEXT,
  main_challenge   TEXT,
  completed_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
