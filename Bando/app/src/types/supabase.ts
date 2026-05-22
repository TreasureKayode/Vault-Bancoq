/**
 * Supabase Database Type Definitions
 * 
 * This file contains the TypeScript types for your Supabase database schema.
 * These types ensure type safety when interacting with the database.
 * 
 * To generate these types automatically from your Supabase project:
 * 1. Install Supabase CLI: npm install -g supabase
 * 2. Login: supabase login
 * 3. Generate types: supabase gen types typescript --project-id your-project-ref > src/types/supabase.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      /**
       * Transactions table - stores all income and expense records
       * RLS Policy: Users can only access their own records (user_id = auth.uid())
       */
      transactions: {
        Row: {
          id: string
          user_id: string
          amount: number
          type: 'income' | 'expense'
          category: string
          description: string
          date: string
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string
          amount: number
          type: 'income' | 'expense'
          category: string
          description: string
          date: string
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          amount?: number
          type?: 'income' | 'expense'
          category?: string
          description?: string
          date?: string
          created_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      /**
       * Profiles table - stores additional user information
       * RLS Policy: Users can only access their own profile (id = auth.uid())
       */
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          currency: string
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          currency?: string
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          currency?: string
          created_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      /**
       * Budgets table - stores monthly spending limits per category
       * RLS Policy: Users can only access their own budgets (user_id = auth.uid())
       */
      budgets: {
        Row: {
          id: string
          user_id: string
          category: string
          monthly_limit: number
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string
          category: string
          monthly_limit: number
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          category?: string
          monthly_limit?: number
          created_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budgets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      // ── Gamification ──────────────────────────────────────
      financial_goals: {
        Row: {
          id: string
          user_id: string
          title: string
          target_amount: number
          current_amount: number
          deadline: string | null
          is_completed: boolean
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string
          title: string
          target_amount: number
          current_amount?: number
          deadline?: string | null
          is_completed?: boolean
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          target_amount?: number
          current_amount?: number
          deadline?: string | null
          is_completed?: boolean
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          id: string
          user_id: string
          badge_id: string
          earned_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          badge_id: string
          earned_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          badge_id?: string
          earned_at?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          id: string
          user_id: string
          login_streak: number
          last_login_date: string | null
          health_score: number
          updated_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string
          login_streak?: number
          last_login_date?: string | null
          health_score?: number
          updated_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          login_streak?: number
          last_login_date?: string | null
          health_score?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      // ── Archiving ─────────────────────────────────────────
      report_archives: {
        Row: {
          id: string
          user_id: string
          month: string
          file_path: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          month: string
          file_path: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          month?: string
          file_path?: string
          created_at?: string
        }
        Relationships: []
      }
      // ── Household Groups ───────────────────────────────────
      household_groups: {
        Row: {
          id: string
          name: string
          owner_id: string
          invite_code: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          owner_id?: string
          invite_code: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          invite_code?: string
          created_at?: string
        }
        Relationships: []
      }
      household_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: 'owner' | 'member'
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id?: string
          role?: 'owner' | 'member'
          joined_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          role?: 'owner' | 'member'
          joined_at?: string
        }
        Relationships: []
      }
      group_transactions: {
        Row: {
          id: string
          group_id: string
          added_by: string | null
          amount: number
          type: 'income' | 'expense'
          category: string
          description: string
          date: string
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          group_id: string
          added_by?: string | null
          amount: number
          type: 'income' | 'expense'
          category: string
          description: string
          date: string
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          group_id?: string
          added_by?: string | null
          amount?: number
          type?: 'income' | 'expense'
          category?: string
          description?: string
          date?: string
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      group_budgets: {
        Row: {
          id: string
          group_id: string
          category: string
          monthly_limit: number
          created_at: string
          updated_at: string | null
        }
        Insert: {
          id?: string
          group_id: string
          category: string
          monthly_limit: number
          created_at?: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          group_id?: string
          category?: string
          monthly_limit?: number
          created_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// Helper types for common operations
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Insertables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type Updateables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']

// Specific table row types
export type TransactionRow = Tables<'transactions'>
export type ProfileRow = Tables<'profiles'>
