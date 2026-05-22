/**
 * useCategories Hook
 * 
 * This custom hook provides category management functionality.
 * It returns predefined categories and allows for custom categories
 * to be added by the user.
 * 
 * Features:
 * - Predefined income and expense categories
 * - Custom category management
 * - Category color coding
 * - Category statistics
 */

import { useState, useCallback } from 'react';
import type { TransactionType } from '../types';

// ============================================
// PREDEFINED CATEGORIES
// ============================================

/**
 * Default expense categories with color coding
 */
export const EXPENSE_CATEGORIES: { name: string; color: string; icon: string }[] = [
  { name: 'Food', color: '#EF4444', icon: 'utensils' },
  { name: 'Transport', color: '#F59E0B', icon: 'car' },
  { name: 'Bills', color: '#3B82F6', icon: 'file-text' },
  { name: 'Entertainment', color: '#8B5CF6', icon: 'film' },
  { name: 'Shopping', color: '#EC4899', icon: 'shopping-bag' },
  { name: 'Health', color: '#10B981', icon: 'heart' },
  { name: 'Education', color: '#6366F1', icon: 'book' },
  { name: 'Housing', color: '#14B8A6', icon: 'home' },
  { name: 'Insurance', color: '#84CC16', icon: 'shield' },
  { name: 'Savings', color: '#06B6D4', icon: 'piggy-bank' },
  { name: 'Other', color: '#6B7280', icon: 'more-horizontal' },
];

/**
 * Default income categories with color coding
 */
export const INCOME_CATEGORIES: { name: string; color: string; icon: string }[] = [
  { name: 'Salary', color: '#10B981', icon: 'briefcase' },
  { name: 'Freelance', color: '#3B82F6', icon: 'laptop' },
  { name: 'Investments', color: '#8B5CF6', icon: 'trending-up' },
  { name: 'Business', color: '#F59E0B', icon: 'building' },
  { name: 'Gifts', color: '#EC4899', icon: 'gift' },
  { name: 'Other', color: '#6B7280', icon: 'more-horizontal' },
];

// ============================================
// HOOK INTERFACE
// ============================================

interface UseCategoriesReturn {
  // Predefined categories
  expenseCategories: typeof EXPENSE_CATEGORIES;
  incomeCategories: typeof INCOME_CATEGORIES;
  
  // Custom categories
  customCategories: string[];
  addCustomCategory: (name: string, type: TransactionType) => void;
  removeCustomCategory: (name: string) => void;
  
  // Helpers
  getCategoriesByType: (type: TransactionType) => string[];
  getCategoryColor: (category: string) => string;
  getCategoryIcon: (category: string) => string;
  isValidCategory: (category: string, type: TransactionType) => boolean;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

export function useCategories(): UseCategoriesReturn {
  // State for custom categories
  const [customCategories, setCustomCategories] = useState<string[]>([]);

  // ============================================
  // CUSTOM CATEGORY MANAGEMENT
  // ============================================

  /**
   * Add a new custom category
   */
  const addCustomCategory = useCallback((name: string, _type: TransactionType) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setCustomCategories((prev) => {
      // Don't add duplicates
      if (prev.includes(trimmedName)) return prev;
      return [...prev, trimmedName];
    });
  }, []);

  /**
   * Remove a custom category
   */
  const removeCustomCategory = useCallback((name: string) => {
    setCustomCategories((prev) => prev.filter((c) => c !== name));
  }, []);

  // ============================================
  // CATEGORY HELPERS
  // ============================================

  /**
   * Get all categories for a specific transaction type
   */
  const getCategoriesByType = useCallback((type: TransactionType): string[] => {
    const predefined = type === 'income' 
      ? INCOME_CATEGORIES.map(c => c.name)
      : EXPENSE_CATEGORIES.map(c => c.name);
    
    return [...predefined, ...customCategories];
  }, [customCategories]);

  /**
   * Get the color for a category
   */
  const getCategoryColor = useCallback((category: string): string => {
    // Check expense categories
    const expenseCat = EXPENSE_CATEGORIES.find(c => c.name === category);
    if (expenseCat) return expenseCat.color;

    // Check income categories
    const incomeCat = INCOME_CATEGORIES.find(c => c.name === category);
    if (incomeCat) return incomeCat.color;

    // Default color for custom categories
    return '#6B7280';
  }, []);

  /**
   * Get the icon for a category
   */
  const getCategoryIcon = useCallback((category: string): string => {
    // Check expense categories
    const expenseCat = EXPENSE_CATEGORIES.find(c => c.name === category);
    if (expenseCat) return expenseCat.icon;

    // Check income categories
    const incomeCat = INCOME_CATEGORIES.find(c => c.name === category);
    if (incomeCat) return incomeCat.icon;

    // Default icon for custom categories
    return 'tag';
  }, []);

  /**
   * Check if a category is valid for a transaction type
   */
  const isValidCategory = useCallback((category: string, type: TransactionType): boolean => {
    const validCategories = getCategoriesByType(type);
    return validCategories.includes(category);
  }, [getCategoriesByType]);

  // ============================================
  // RETURN VALUE
  // ============================================

  return {
    expenseCategories: EXPENSE_CATEGORIES,
    incomeCategories: INCOME_CATEGORIES,
    customCategories,
    addCustomCategory,
    removeCustomCategory,
    getCategoriesByType,
    getCategoryColor,
    getCategoryIcon,
    isValidCategory,
  };
}

export default useCategories;