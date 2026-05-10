-- Migration 007: Add phone number to admins table

ALTER TABLE admins ADD COLUMN IF NOT EXISTS phone TEXT;
