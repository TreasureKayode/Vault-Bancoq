/**
 * Personal Finance Management System - Type Definitions
 * 
 * This file contains all TypeScript interfaces and types used throughout the application.
 * Centralizing types ensures consistency and makes the codebase more maintainable.
 */

// ============================================
// USER & AUTHENTICATION TYPES
// ============================================

/**
 * Represents a user profile in the system
 * Extends the base Supabase auth user with additional profile data
 */
export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  currency?: string;
  created_at: string;
  updated_at?: string;
}

/**
 * Login credentials for authentication
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Registration data for new user signup
 */
export interface RegisterCredentials {
  email: string;
  password: string;
  full_name?: string;
}

// ============================================
// TRANSACTION TYPES
// ============================================

/**
 * Transaction type - either income or expense
 */
export type TransactionType = 'income' | 'expense';

/**
 * Represents a financial transaction in the system
 * This is the core data model for the PFMS
 */
export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string; // ISO date string
  created_at: string;
  updated_at: string | null;
}

/**
 * Data required to create a new transaction
 */
export interface CreateTransactionData {
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string;
}

/**
 * Data for updating an existing transaction
 * All fields are optional since we might only update specific fields
 */
export interface UpdateTransactionData {
  amount?: number;
  type?: TransactionType;
  category?: string;
  description?: string;
  date?: string;
}

// ============================================
// CATEGORY TYPES
// ============================================

/**
 * Predefined expense categories
 * These are the default categories available to all users
 */
export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Bills',
  'Entertainment',
  'Shopping',
  'Health',
  'Education',
  'Housing',
  'Insurance',
  'Savings',
  'Other'
] as const;

/**
 * Predefined income categories
 */
export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Gifts',
  'Other'
] as const;

/**
 * Type for expense categories
 */
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number];

/**
 * Type for income categories
 */
export type IncomeCategory = typeof INCOME_CATEGORIES[number];

/**
 * Combined category type
 */
export type Category = ExpenseCategory | IncomeCategory;

// ============================================
// DASHBOARD & SUMMARY TYPES
// ============================================

/**
 * Financial summary for the dashboard
 * Contains aggregated data for display
 */
export interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  recentTransactions: Transaction[];
}

/**
 * Category breakdown for charts
 * Used in pie chart to show expense distribution
 */
export interface CategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

/**
 * Monthly data for bar charts
 * Shows income vs expenses over time
 */
export interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
}

// ============================================
// BUDGET TYPES
// ============================================

/**
 * Represents a budget limit for a specific expense category
 */
export interface Budget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
  updated_at: string | null;
}

/**
 * Budget progress tracking - combines budget limit with actual spending
 */
export interface BudgetProgress {
  category: string;
  limit: number;
  spent: number;
  percentage: number;
  isWarning: boolean;  // true when >= 80%
  isOver: boolean;     // true when >= 100%
}

// ============================================
// FILTER & SEARCH TYPES
// ============================================

/**
 * Filter options for transactions
 */
export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  type?: TransactionType | 'all';
  searchQuery?: string;
}

/**
 * Sort options for transactions
 */
export type SortField = 'date' | 'amount' | 'category';
export type SortOrder = 'asc' | 'desc';

export interface SortOptions {
  field: SortField;
  order: SortOrder;
}

// ============================================
// UI & THEME TYPES
// ============================================

/**
 * Theme mode - light or dark
 */
export type ThemeMode = 'light' | 'dark';

/**
 * Toast notification types
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * Toast notification interface
 */
export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

/**
 * Navigation item for sidebar/menu
 */
export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

// ============================================
// API RESPONSE TYPES
// ============================================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
}

/**
 * Pagination info for list queries
 */
export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

// ============================================
// GAMIFICATION TYPES
// ============================================

/**
 * A user-defined financial goal with a target and deadline
 */
export interface FinancialGoal {
  id: string;
  user_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null; // ISO date string
  is_completed: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface CreateGoalData {
  title: string;
  target_amount: number;
  current_amount?: number;
  deadline?: string;
}

/**
 * A badge the user has earned
 */
export interface UserAchievement {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
}

/**
 * Static definition of a badge
 */
export interface BadgeDefinition {
  id: string;
  emoji: string;
  title: string;
  description: string;
  how: string; // short unlock hint shown to user
}

/**
 * User login streak and health score data
 */
export interface UserStats {
  id: string;
  user_id: string;
  login_streak: number;
  last_login_date: string | null;
  health_score: number;
  updated_at: string | null;
}

// ============================================
// ARCHIVING TYPES
// ============================================

/**
 * Metadata record for a stored monthly PDF report
 */
export interface ReportArchive {
  id: string;
  user_id: string;
  month: string;        // format: YYYY-MM
  file_path: string;    // path inside Supabase Storage
  created_at: string;
}

// ============================================
// HOUSEHOLD GROUP TYPES
// ============================================

/**
 * A shared household group
 */
export interface HouseholdGroup {
  id: string;
  name: string;
  owner_id: string;
  invite_code: string;
  created_at: string;
}

/**
 * Membership link between a user and a group
 */
export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'owner' | 'member';
  joined_at: string;
  // joined via profile join
  profiles?: {
    full_name: string | null;
    email: string;
    avatar_url: string | null;
  };
}

/**
 * A shared transaction belonging to a group
 */
export interface GroupTransaction {
  id: string;
  group_id: string;
  added_by: string; // user_id
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string;
  created_at: string;
  updated_at: string | null;
}

/**
 * A shared budget belonging to a group
 */
export interface GroupBudget {
  id: string;
  group_id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
  updated_at: string | null;
}

