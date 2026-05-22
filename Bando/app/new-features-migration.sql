-- ==========================================================
-- Vault Banco — New Features Migration
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ==========================================================

-- ==========================================================
-- FEATURE 3: GAMIFICATION
-- ==========================================================

-- Financial goals per user
CREATE TABLE IF NOT EXISTS financial_goals (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  target_amount DECIMAL(12,2) NOT NULL CHECK (target_amount > 0),
  current_amount DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  deadline DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE financial_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own goals"
  ON financial_goals FOR ALL USING (auth.uid() = user_id);

CREATE TRIGGER update_financial_goals_updated_at
  BEFORE UPDATE ON financial_goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_financial_goals_user_id ON financial_goals(user_id);

-- --------------------

-- Earned achievement badges
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  badge_id TEXT NOT NULL,
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own achievements"
  ON user_achievements FOR ALL USING (auth.uid() = user_id);

CREATE INDEX idx_user_achievements_user_id ON user_achievements(user_id);

-- --------------------

-- Login streak and health score tracking
CREATE TABLE IF NOT EXISTS user_stats (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  login_streak INTEGER NOT NULL DEFAULT 0,
  last_login_date DATE,
  health_score INTEGER NOT NULL DEFAULT 50,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own stats"
  ON user_stats FOR ALL USING (auth.uid() = user_id);

-- ==========================================================
-- FEATURE 2: MONTHLY REPORT ARCHIVING
-- ==========================================================

-- Metadata table for stored PDF reports
CREATE TABLE IF NOT EXISTS report_archives (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL,          -- format: YYYY-MM
  file_path TEXT NOT NULL,      -- path inside Supabase Storage bucket 'reports'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, month)
);

ALTER TABLE report_archives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own report archives"
  ON report_archives FOR ALL USING (auth.uid() = user_id);

CREATE INDEX idx_report_archives_user_id ON report_archives(user_id);

-- Supabase Storage bucket (run via Dashboard > Storage, or use the SQL below)
-- NOTE: Create a private bucket named 'reports' in your Supabase Storage dashboard.
-- Then add the following storage policy:
--
-- Policy name: "Users access their own reports"
-- Allowed operations: SELECT, INSERT, UPDATE, DELETE
-- Policy definition:
--   (auth.uid()::text = (storage.foldername(name))[1])
--
-- This ensures each user can only access files in their own folder.

-- ==========================================================
-- FEATURE 1: HOUSEHOLD GROUPS
-- ==========================================================

-- The group itself
CREATE TABLE IF NOT EXISTS household_groups (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE household_groups ENABLE ROW LEVEL SECURITY;

-- Anyone who is a member can view the group
CREATE POLICY "Group members can view their groups"
  ON household_groups FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM household_members
      WHERE household_members.group_id = household_groups.id
        AND household_members.user_id = auth.uid()
    )
  );

-- Only the owner can update or delete
CREATE POLICY "Owners can modify their groups"
  ON household_groups FOR ALL
  USING (auth.uid() = owner_id);

-- Anyone can create a group
CREATE POLICY "Authenticated users can create groups"
  ON household_groups FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- --------------------

-- Group membership
CREATE TABLE IF NOT EXISTS household_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id UUID REFERENCES household_groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'member')) DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;

-- Members can see other members in their groups
CREATE POLICY "Members can view their group's members"
  ON household_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM household_members hm
      WHERE hm.group_id = household_members.group_id
        AND hm.user_id = auth.uid()
    )
  );

-- Any authenticated user can join a group (insert themselves)
CREATE POLICY "Users can join groups"
  ON household_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Members can delete themselves (leave), owners can delete anyone in their group
CREATE POLICY "Members can leave groups"
  ON household_members FOR DELETE
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM household_groups
      WHERE household_groups.id = household_members.group_id
        AND household_groups.owner_id = auth.uid()
    )
  );

CREATE INDEX idx_household_members_group_id ON household_members(group_id);
CREATE INDEX idx_household_members_user_id ON household_members(user_id);

-- --------------------

-- Shared group transactions
CREATE TABLE IF NOT EXISTS group_transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id UUID REFERENCES household_groups(id) ON DELETE CASCADE NOT NULL,
  added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE group_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Group members access group transactions"
  ON group_transactions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM household_members
      WHERE household_members.group_id = group_transactions.group_id
        AND household_members.user_id = auth.uid()
    )
  );

CREATE TRIGGER update_group_transactions_updated_at
  BEFORE UPDATE ON group_transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_group_transactions_group_id ON group_transactions(group_id);

ALTER PUBLICATION supabase_realtime ADD TABLE group_transactions;

-- --------------------

-- Shared group budgets
CREATE TABLE IF NOT EXISTS group_budgets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  group_id UUID REFERENCES household_groups(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  monthly_limit DECIMAL(12,2) NOT NULL CHECK (monthly_limit > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, category)
);

ALTER TABLE group_budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Group members access group budgets"
  ON group_budgets FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM household_members
      WHERE household_members.group_id = group_budgets.group_id
        AND household_members.user_id = auth.uid()
    )
  );

CREATE TRIGGER update_group_budgets_updated_at
  BEFORE UPDATE ON group_budgets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX idx_group_budgets_group_id ON group_budgets(group_id);

-- ==========================================================
-- DONE
-- Verify with:
-- SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public'
--   ORDER BY table_name;
-- ==========================================================
