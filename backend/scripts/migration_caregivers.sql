-- ═══════════════════════════════════════════════
-- AssistLink Migration: Caregiver Images + Tracking
-- Run this in Supabase SQL Editor
-- ═══════════════════════════════════════════════

-- 1) Add photo and description to caregivers
ALTER TABLE caregivers ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE caregivers ADD COLUMN IF NOT EXISTS description TEXT;

-- 2) Add GPS tracking columns to bookings (for live map tracking)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS caregiver_lat DOUBLE PRECISION;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS caregiver_lng DOUBLE PRECISION;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS pickup_lat DOUBLE PRECISION;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS pickup_lng DOUBLE PRECISION;
