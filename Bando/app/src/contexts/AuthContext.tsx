/**
 * Authentication Context
 * 
 * This context provides authentication state and methods throughout the application.
 * It handles user session management, login, logout, and registration.
 * 
 * Usage:
 * - Wrap your app with <AuthProvider>
 * - Use useAuth() hook in any component to access auth state and methods
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import type { UserProfile, LoginCredentials, RegisterCredentials } from '../types';

// ============================================
// CONTEXT TYPE DEFINITION
// ============================================

interface AuthContextType {
  // State
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  
  // Actions
  login: (credentials: LoginCredentials) => Promise<{ error: Error | null }>;
  register: (credentials: RegisterCredentials) => Promise<{ error: Error | null }>;
  verifySignupCode: (email: string, code: string) => Promise<{ error: Error | null }>;
  resendSignupCode: (email: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
}

// ============================================
// CONTEXT CREATION
// ============================================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================
// HOOK
// ============================================

/**
 * Custom hook to access authentication context
 * @throws Error if used outside of AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// ============================================
// PROVIDER COMPONENT
// ============================================

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // State
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Computed
  const isAuthenticated = !!user && !!session;

  // ============================================
  // INITIALIZATION EFFECT
  // ============================================

  useEffect(() => {
    // Check for existing session on mount
    const initializeAuth = async () => {
      try {
        setLoading(true);
        
        // Get current session
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        
        // If we have a user, fetch their profile
        if (currentSession?.user) {
          await fetchProfile(currentSession.user.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        console.log('Auth state changed:', event);
        setSession(newSession);
        setUser(newSession?.user ?? null);
        
        if (newSession?.user) {
          await fetchProfile(newSession.user.id);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // ============================================
  // PROFILE FETCHING
  // ============================================

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      if (data) {
        setProfile(data as UserProfile);
      }
    } catch (error) {
      console.error('Error in fetchProfile:', error);
    }
  };

  // ============================================
  // AUTHENTICATION ACTIONS
  // ============================================

  /**
   * Login with email and password
   */
  const login = useCallback(async (credentials: LoginCredentials) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, []);

  /**
   * Register a new user
   */
  const register = useCallback(async (credentials: RegisterCredentials) => {
    try {
      const { error } = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          data: {
            full_name: credentials.full_name || '',
          },
        },
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, []);

  /**
   * Verify the sign-up code emailed to the user.
   * On success Supabase creates a session, so the user is logged in.
   */
  const verifySignupCode = useCallback(async (email: string, code: string) => {
    try {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, []);

  /**
   * Send a fresh sign-up verification code
   */
  const resendSignupCode = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, []);

  /**
   * Logout the current user
   */
  const logout = useCallback(async () => {
    try {
      // Use scope: 'local' to avoid issues with the custom lock function
      await supabase.auth.signOut({ scope: 'local' });
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      // Always clear state, even if signOut throws
      setUser(null);
      setSession(null);
      setProfile(null);
    }
  }, []);

  /**
   * Send password reset email
   */
  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, []);

  /**
   * Update user profile
   */
  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    try {
      if (!user) {
        return { error: new Error('No user logged in') };
      }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (!error) {
        // Refresh profile after update
        await fetchProfile(user.id);
      }

      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  }, [user]);

  /**
   * Refresh the current user's profile
   */
  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  }, [user]);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value: AuthContextType = {
    user,
    session,
    profile,
    loading,
    isAuthenticated,
    login,
    register,
    verifySignupCode,
    resendSignupCode,
    logout,
    resetPassword,
    updateProfile,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
