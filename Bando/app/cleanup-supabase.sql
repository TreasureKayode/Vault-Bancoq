-- ==========================================================
-- Bando PFMS — Cleanup Script
-- Drops all tables created for the Goals, Badges, Group,
-- and Report Archiving features that have been removed.
--
-- HOW TO USE:
-- 1. Go to your Supabase project dashboard
-- 2. Click "SQL Editor" in the left sidebar
-- 3. Paste this entire script and click "Run"
-- ==========================================================

-- Drop Group feature tables (order matters due to foreign keys)
DROP TABLE IF EXISTS group_budgets CASCADE;
DROP TABLE IF EXISTS group_transactions CASCADE;
DROP TABLE IF EXISTS household_members CASCADE;
DROP TABLE IF EXISTS household_groups CASCADE;

-- Drop Gamification / Goals feature tables
DROP TABLE IF EXISTS user_achievements CASCADE;
DROP TABLE IF EXISTS user_stats CASCADE;
DROP TABLE IF EXISTS financial_goals CASCADE;

-- Drop Report Archiving table
DROP TABLE IF EXISTS report_archives CASCADE;

-- ==========================================================
-- Verify cleanup — run this after to confirm they are gone:
-- SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public'
--   ORDER BY table_name;
--
-- You should only see: budgets, profiles, transactions
-- ==========================================================
