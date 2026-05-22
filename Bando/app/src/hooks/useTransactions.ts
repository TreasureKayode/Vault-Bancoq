/**
 * useTransactions Hook
 * 
 * This custom hook manages all transaction-related operations.
 * It provides a clean interface for CRUD operations and handles
 * loading states, errors, and data caching.
 * 
 * Features:
 * - Fetch all transactions
 * - Create, update, delete transactions
 * - Filter and search transactions
 * - Sort transactions
 * - Real-time updates via Supabase subscriptions
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { 
  Transaction, 
  CreateTransactionData, 
  UpdateTransactionData,
  TransactionFilters,
  SortOptions 
} from '../types';

// ============================================
// HOOK INTERFACE
// ============================================

interface UseTransactionsReturn {
  // State
  transactions: Transaction[];
  loading: boolean;
  error: Error | null;
  
  // Filters
  filters: TransactionFilters;
  setFilters: (filters: TransactionFilters) => void;
  clearFilters: () => void;
  
  // Sorting
  sortOptions: SortOptions;
  setSortOptions: (options: SortOptions) => void;
  
  // CRUD Operations
  fetchTransactions: () => Promise<void>;
  createTransaction: (data: CreateTransactionData) => Promise<{ success: boolean; error: Error | null }>;
  updateTransaction: (id: string, data: UpdateTransactionData) => Promise<{ success: boolean; error: Error | null }>;
  deleteTransaction: (id: string) => Promise<{ success: boolean; error: Error | null }>;
  
  // Derived Data
  filteredTransactions: Transaction[];
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  recentTransactions: Transaction[];
}

// ============================================
// DEFAULT VALUES
// ============================================

const DEFAULT_FILTERS: TransactionFilters = {
  startDate: undefined,
  endDate: undefined,
  type: 'all',
  searchQuery: '',
};

const DEFAULT_SORT: SortOptions = {
  field: 'date',
  order: 'desc',
};

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useTransactions(): UseTransactionsReturn {
  const { user, loading: authLoading } = useAuth();
  const { showSuccess, showError } = useToast();
  
  // State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true); // start true so skeleton shows until first fetch completes
  const [error, setError] = useState<Error | null>(null);
  const [filters, setFiltersState] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [sortOptions, setSortOptions] = useState<SortOptions>(DEFAULT_SORT);

  // ============================================
  // FETCH TRANSACTIONS
  // ============================================

  const fetchTransactions = useCallback(async () => {
    // Wait for auth to finish — if still loading, keep the skeleton visible
    if (authLoading) return;
    // Auth done but no user (shouldn't happen in protected route, but just in case)
    if (!user) { setLoading(false); return; }

    try {
      setLoading(true);
      setError(null);

      const { data, error: supabaseError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      setTransactions(data || []);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to fetch transactions');
      setError(error);
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  // Initial fetch
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // ============================================
  // REAL-TIME SUBSCRIPTION
  // ============================================

  useEffect(() => {
    if (!user) return;

    // Subscribe to transaction changes
    const subscription = supabase
      .channel('transactions')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Real-time update:', payload);
          
          // Handle different event types
          if (payload.eventType === 'INSERT') {
            setTransactions((prev) => [payload.new as Transaction, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setTransactions((prev) =>
              prev.map((t) => (t.id === payload.new.id ? (payload.new as Transaction) : t))
            );
          } else if (payload.eventType === 'DELETE') {
            setTransactions((prev) => prev.filter((t) => t.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user]);

  // ============================================
  // CREATE TRANSACTION
  // ============================================

  const createTransaction = useCallback(async (
    data: CreateTransactionData
  ): Promise<{ success: boolean; error: Error | null }> => {
    if (!user) {
      return { success: false, error: new Error('User not authenticated') };
    }

    try {
      const { error: supabaseError } = await supabase
        .from('transactions')
        .insert([
          {
            ...data,
            user_id: user.id,
          },
        ]);

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      showSuccess('Transaction added successfully!');
      return { success: true, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create transaction');
      showError(error.message);
      return { success: false, error };
    }
  }, [user, showSuccess, showError]);

  // ============================================
  // UPDATE TRANSACTION
  // ============================================

  const updateTransaction = useCallback(async (
    id: string,
    data: UpdateTransactionData
  ): Promise<{ success: boolean; error: Error | null }> => {
    if (!user) {
      return { success: false, error: new Error('User not authenticated') };
    }

    try {
      const { error: supabaseError } = await supabase
        .from('transactions')
        .update(data)
        .eq('id', id)
        .eq('user_id', user.id);

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      showSuccess('Transaction updated successfully!');
      return { success: true, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to update transaction');
      showError(error.message);
      return { success: false, error };
    }
  }, [user, showSuccess, showError]);

  // ============================================
  // DELETE TRANSACTION
  // ============================================

  const deleteTransaction = useCallback(async (
    id: string, silent = false
  ): Promise<{ success: boolean; error: Error | null }> => {
    if (!user) {
      return { success: false, error: new Error('User not authenticated') };
    }

    try {
      const { error: supabaseError } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      if (!silent) showSuccess('Transaction deleted successfully!');
      return { success: true, error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to delete transaction');
      if (!silent) showError(error.message);
      return { success: false, error };
    }
  }, [user, showSuccess, showError]);

  // ============================================
  // FILTER & SORT HELPERS
  // ============================================

  const setFilters = useCallback((newFilters: TransactionFilters) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  // ============================================
  // DERIVED DATA (FILTERED & SORTED)
  // ============================================

  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    // Apply type filter
    if (filters.type && filters.type !== 'all') {
      result = result.filter((t) => t.type === filters.type);
    }

    // Apply date range filter
    if (filters.startDate) {
      result = result.filter((t) => new Date(t.date) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      result = result.filter((t) => new Date(t.date) <= new Date(filters.endDate!));
    }

    // Apply search query
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.description.toLowerCase().includes(query) ||
          t.category.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    result.sort((a, b) => {
      let comparison = 0;
      
      switch (sortOptions.field) {
        case 'date':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'category':
          comparison = a.category.localeCompare(b.category);
          break;
        default:
          comparison = 0;
      }

      return sortOptions.order === 'desc' ? -comparison : comparison;
    });

    return result;
  }, [transactions, filters, sortOptions]);

  // ============================================
  // FINANCIAL SUMMARIES
  // ============================================

  const totalIncome = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalExpenses = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const balance = useMemo(() => {
    return totalIncome - totalExpenses;
  }, [totalIncome, totalExpenses]);

  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  // ============================================
  // RETURN VALUE
  // ============================================

  return {
    transactions,
    loading,
    error,
    filters,
    setFilters,
    clearFilters,
    sortOptions,
    setSortOptions,
    fetchTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    filteredTransactions,
    totalIncome,
    totalExpenses,
    balance,
    recentTransactions,
  };
}

export default useTransactions;
