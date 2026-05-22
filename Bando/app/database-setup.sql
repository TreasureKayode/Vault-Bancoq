-- Personal Finance Management System - Database Setup
-- 
-- Run this SQL script in your Supabase SQL Editor to set up the database
-- This creates the necessary tables, policies, and triggers

-- ============================================
-- EXTENSIONS
-- ============================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Transactions table - stores all income and expense records
CREATE TABLE transactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Profiles table - stores additional user information
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  currency TEXT DEFAULT 'USD',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on tables
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES FOR TRANSACTIONS
-- ============================================

-- Users can only view their own transactions
CREATE POLICY "Users can only view their own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own transactions
CREATE POLICY "Users can only insert their own transactions"
  ON transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own transactions
CREATE POLICY "Users can only update their own transactions"
  ON transactions FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can only delete their own transactions
CREATE POLICY "Users can only delete their own transactions"
  ON transactions FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- POLICIES FOR PROFILES
-- ============================================

-- Users can only view their own profile
CREATE POLICY "Users can only view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can only insert their own profile
CREATE POLICY "Users can only insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Users can only update their own profile
CREATE POLICY "Users can only update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================
-- TRIGGERS AND FUNCTIONS
-- ============================================

-- Function to handle new user signup
-- Automatically creates a profile when a new user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call handle_new_user when a new user is created
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for transactions table
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger for profiles table
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- INDEXES (for better performance)
-- ============================================

-- Index on user_id for faster queries
CREATE INDEX idx_transactions_user_id ON transactions(user_id);

-- Index on date for faster sorting and filtering
CREATE INDEX idx_transactions_date ON transactions(date);

-- Index on type for faster filtering
CREATE INDEX idx_transactions_type ON transactions(type);

-- Index on category for faster filtering
CREATE INDEX idx_transactions_category ON transactions(category);

-- ============================================
-- REALTIME SETUP
-- ============================================

-- Enable realtime for transactions table
-- This allows the frontend to receive live updates
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;

-- ============================================
-- BUDGETS TABLE
-- ============================================

-- Budgets table - stores monthly spending limits per category
CREATE TABLE budgets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  monthly_limit DECIMAL(12, 2) NOT NULL CHECK (monthly_limit > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, category)
);

-- Enable RLS on budgets
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Users can only view their own budgets
CREATE POLICY "Users can only view their own budgets"
  ON budgets FOR SELECT
  USING (auth.uid() = user_id);

-- Users can only insert their own budgets
CREATE POLICY "Users can only insert their own budgets"
  ON budgets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can only update their own budgets
CREATE POLICY "Users can only update their own budgets"
  ON budgets FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can only delete their own budgets
CREATE POLICY "Users can only delete their own budgets"
  ON budgets FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for budgets updated_at
CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON budgets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Index on user_id for faster queries
CREATE INDEX idx_budgets_user_id ON budgets(user_id);

-- Enable realtime for budgets table
ALTER PUBLICATION supabase_realtime ADD TABLE budgets;

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================

-- Uncomment the following to insert sample data for a test user
-- Replace 'your-test-user-uuid' with an actual user UUID

/*
INSERT INTO transactions (user_id, amount, type, category, description, date)
VALUES 
  ('your-test-user-uuid', 5000.00, 'income', 'Salary', 'Monthly salary', '2024-01-01'),
  ('your-test-user-uuid', 150.00, 'expense', 'Food', 'Grocery shopping', '2024-01-02'),
  ('your-test-user-uuid', 50.00, 'expense', 'Transport', 'Gas refill', '2024-01-03'),
  ('your-test-user-uuid', 100.00, 'expense', 'Bills', 'Electricity bill', '2024-01-05'),
  ('your-test-user-uuid', 200.00, 'expense', 'Entertainment', 'Movie night', '2024-01-07');
*/

-- ============================================
-- VERIFICATION
-- ============================================

-- Run these queries to verify the setup:

-- Check if tables exist
-- SELECT * FROM information_schema.tables WHERE table_schema = 'public';

-- Check if RLS is enabled
-- SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('transactions', 'profiles');

-- Check if policies exist
-- SELECT * FROM pg_policies WHERE tablename IN ('transactions', 'profiles');
