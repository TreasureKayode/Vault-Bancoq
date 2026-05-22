/**
 * Supabase Client Configuration
 * 
 * This file initializes the Supabase client and provides typed access
 * to the database. It handles authentication and database operations.
 * 
 * IMPORTANT: In a real production environment, these credentials should be
 * stored in environment variables (.env file) and not committed to version control.
 * 
 * For this academic project, we're using placeholder values that should be
 * replaced with your actual Supabase project credentials.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

// ============================================
// SUPABASE CONFIGURATION
// ============================================

/**
 * Your Supabase project URL
 * Get this from your Supabase dashboard: Project Settings > API > Project URL
 * 
 * Example: 'https://your-project-ref.supabase.co'
 */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://your-project-ref.supabase.co';

/**
 * Your Supabase anonymous/public API key
 * Get this from your Supabase dashboard: Project Settings > API > Project API keys
 * Use the 'anon' (public) key, NOT the service_role key
 * 
 * Example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
 */
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key-here';

// ============================================
// CLIENT INITIALIZATION
// ============================================

/**
 * Typed Supabase client instance
 * This provides TypeScript IntelliSense for your database schema
 */
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Prevent "AbortError: Lock broken by another request with the 'steal' option"
    // caused by React Strict Mode double-mounting components
    lock: async (_name: string, _acquireTimeout: number, fn: () => Promise<any>) => {
      return await fn();
    },
  },
});

// ============================================
// AUTHENTICATION HELPERS
// ============================================

/**
 * Sign up a new user with email and password
 * @param email - User's email address
 * @param password - User's password (min 6 characters)
 * @param metadata - Optional user metadata (e.g., full_name)
 */
export async function signUp(email: string, password: string, metadata?: { full_name?: string }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: metadata,
    },
  });
  return { data, error };
}

/**
 * Sign in an existing user with email and password
 * @param email - User's email address
 * @param password - User's password
 */
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
}

/**
 * Sign out the current user
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

/**
 * Send password reset email to user
 * @param email - User's email address
 */
export async function resetPassword(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  return { data, error };
}

/**
 * Update user's password
 * @param newPassword - New password to set
 */
export async function updatePassword(newPassword: string) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  return { data, error };
}

/**
 * Get the current session
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  return { data, error };
}

/**
 * Get the current user
 */
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
}

// ============================================
// DATABASE OPERATIONS - TRANSACTIONS
// ============================================

/**
 * Fetch all transactions for the current user
 * Results are automatically filtered by RLS policy to only show user's own data
 */
export async function fetchTransactions() {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('date', { ascending: false });
  
  return { data, error };
}

/**
 * Fetch a single transaction by ID
 * @param id - Transaction UUID
 */
export async function fetchTransactionById(id: string) {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', id)
    .single();
  
  return { data, error };
}

/**
 * Create a new transaction
 * @param transaction - Transaction data (without id, user_id, created_at)
 */
export async function createTransaction(transaction: Omit<Database['public']['Tables']['transactions']['Insert'], 'id' | 'user_id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('transactions')
    .insert([transaction])
    .select()
    .single();
  
  return { data, error };
}

/**
 * Update an existing transaction
 * @param id - Transaction UUID
 * @param updates - Partial transaction data to update
 */
export async function updateTransaction(id: string, updates: Database['public']['Tables']['transactions']['Update']) {
  const { data, error } = await supabase
    .from('transactions')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  return { data, error };
}

/**
 * Delete a transaction
 * @param id - Transaction UUID
 */
export async function deleteTransaction(id: string) {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id);
  
  return { error };
}

// ============================================
// DATABASE OPERATIONS - USER PROFILE
// ============================================

/**
 * Fetch the current user's profile
 */
export async function fetchUserProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .single();
  
  return { data, error };
}

/**
 * Update the current user's profile
 * @param updates - Partial profile data to update
 */
export async function updateUserProfile(updates: Database['public']['Tables']['profiles']['Update']) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', (await getCurrentUser()).user?.id || '')
    .select()
    .single();
  
  return { data, error };
}

// ============================================
// REAL-TIME SUBSCRIPTIONS
// ============================================

/**
 * Subscribe to transaction changes for the current user
 * This enables real-time updates in the UI
 * @param callback - Function to call when data changes
 */
export function subscribeToTransactions(callback: (payload: any) => void) {
  return supabase
    .channel('transactions')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'transactions',
      },
      callback
    )
    .subscribe();
}

// ============================================
// DATABASE OPERATIONS - BUDGETS
// ============================================

/**
 * Fetch all budgets for the current user
 */
export async function fetchBudgets() {
  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .order('category', { ascending: true });
  
  return { data, error };
}

/**
 * Create or update a budget for a category
 * Uses upsert to handle both create and update in one call
 * @param category - Expense category name
 * @param monthlyLimit - Monthly spending limit
 */
export async function upsertBudget(category: string, monthlyLimit: number) {
  const { user } = await getCurrentUser();
  if (!user) return { data: null, error: new Error('User not authenticated') };

  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      { user_id: user.id, category, monthly_limit: monthlyLimit },
      { onConflict: 'user_id,category' }
    )
    .select()
    .single();
  
  return { data, error };
}

/**
 * Delete a budget for a category
 * @param id - Budget UUID
 */
export async function deleteBudget(id: string) {
  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id);
  
  return { error };
}

/**
 * Subscribe to budget changes for the current user
 * @param callback - Function to call when data changes
 */
export function subscribeToBudgets(callback: (payload: any) => void) {
  return supabase
    .channel('budgets')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'budgets',
      },
      callback
    )
    .subscribe();
}

// ============================================
// TYPE EXPORTS
// ============================================

export type { Database };
