/**
 * useBudgets Hook
 * 
 * Custom hook for managing budget limits per expense category.
 * Cross-references budgets with current month's transactions
 * to compute spending progress and alert thresholds.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Budget, BudgetProgress, Transaction } from '../types';

// ============================================
// HOOK INTERFACE
// ============================================

interface UseBudgetsReturn {
  budgets: Budget[];
  loading: boolean;
  budgetProgress: BudgetProgress[];
  setBudget: (category: string, monthlyLimit: number) => Promise<{ success: boolean }>;
  removeBudget: (id: string) => Promise<{ success: boolean }>;
  fetchBudgets: () => Promise<void>;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useBudgets(transactions: Transaction[] = []): UseBudgetsReturn {
  const { user, loading: authLoading } = useAuth();
  const { showSuccess, showError } = useToast();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true); // start true so skeleton shows until first fetch completes

  // ============================================
  // FETCH BUDGETS
  // ============================================

  const fetchBudgets = useCallback(async () => {
    // Wait for auth to finish — keep skeleton visible while auth is resolving
    if (authLoading) return;
    // Auth done but no user
    if (!user) { setLoading(false); return; }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .order('category', { ascending: true });

      if (error) throw new Error(error.message);
      setBudgets((data as Budget[]) || []);
    } catch (err) {
      console.error('Error fetching budgets:', err);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  // Initial fetch
  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // ============================================
  // REAL-TIME SUBSCRIPTION
  // ============================================

  useEffect(() => {
    if (!user) return;

    const subscription = supabase
      .channel('budgets')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'budgets',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Refetch on any change
          fetchBudgets();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user, fetchBudgets]);

  // ============================================
  // SET BUDGET (CREATE/UPDATE)
  // ============================================

  const setBudget = useCallback(async (
    category: string,
    monthlyLimit: number
  ): Promise<{ success: boolean }> => {
    if (!user) return { success: false };

    try {
      const { error } = await supabase
        .from('budgets')
        .upsert(
          { user_id: user.id, category, monthly_limit: monthlyLimit },
          { onConflict: 'user_id,category' }
        );

      if (error) throw new Error(error.message);
      showSuccess(`Budget for ${category} saved!`);
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save budget';
      showError(message);
      return { success: false };
    }
  }, [user, showSuccess, showError]);

  // ============================================
  // REMOVE BUDGET
  // ============================================

  const removeBudget = useCallback(async (id: string): Promise<{ success: boolean }> => {
    if (!user) return { success: false };

    try {
      const { error } = await supabase
        .from('budgets')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw new Error(error.message);
      showSuccess('Budget removed!');
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove budget';
      showError(message);
      return { success: false };
    }
  }, [user, showSuccess, showError]);

  // ============================================
  // COMPUTE BUDGET PROGRESS
  // ============================================

  const budgetProgress: BudgetProgress[] = useMemo(() => {
    if (budgets.length === 0) return [];

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Filter to current month's expenses
    const monthExpenses = transactions.filter((t) => {
      const d = new Date(t.date);
      return (
        t.type === 'expense' &&
        d.getMonth() === currentMonth &&
        d.getFullYear() === currentYear
      );
    });

    // Sum spending per category
    const spentByCategory: Record<string, number> = {};
    monthExpenses.forEach((t) => {
      spentByCategory[t.category] = (spentByCategory[t.category] || 0) + t.amount;
    });

    // Map budgets to progress
    return budgets.map((budget) => {
      const spent = spentByCategory[budget.category] || 0;
      const percentage = budget.monthly_limit > 0
        ? Math.round((spent / budget.monthly_limit) * 100)
        : 0;

      return {
        category: budget.category,
        limit: budget.monthly_limit,
        spent,
        percentage,
        isWarning: percentage >= 80 && percentage < 100,
        isOver: percentage >= 100,
      };
    });
  }, [budgets, transactions]);

  // ============================================
  // RETURN VALUE
  // ============================================

  return {
    budgets,
    loading,
    budgetProgress,
    setBudget,
    removeBudget,
    fetchBudgets,
  };
}

export default useBudgets;
