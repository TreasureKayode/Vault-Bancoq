/**
 * Transaction Item Component
 * 
 * This component displays a single transaction in a list.
 * It shows the transaction details with appropriate styling based on type.
 * 
 * Features:
 * - Income/expense type indication
 * - Category icon with color
 * - Amount formatting
 * - Date display
 * - Hover actions (edit/delete)
 */

import React, { useState } from 'react';
import { format } from 'date-fns';
import { 
  Edit2, 
  Trash2, 
  ArrowUpRight, 
  ArrowDownRight,
  Utensils,
  Car,
  FileText,
  Film,
  ShoppingBag,
  Heart,
  Book,
  Home,
  Shield,
  PiggyBank,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Building,
  Gift,
  Tag
} from 'lucide-react';
import type { Transaction } from '../../types';
import { useCategories } from '../../hooks/useCategories';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';

// ============================================
// PROPS INTERFACE
// ============================================

interface TransactionItemProps {
  transaction: Transaction;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  showActions?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
}

// ============================================
// CATEGORY ICON MAP
// ============================================

const categoryIconMap: Record<string, React.ElementType> = {
  // Expense categories
  'Food': Utensils,
  'Transport': Car,
  'Bills': FileText,
  'Entertainment': Film,
  'Shopping': ShoppingBag,
  'Health': Heart,
  'Education': Book,
  'Housing': Home,
  'Insurance': Shield,
  'Savings': PiggyBank,
  'Other': MoreHorizontal,
  // Income categories
  'Salary': Briefcase,
  'Freelance': Laptop,
  'Investments': TrendingUp,
  'Business': Building,
  'Gifts': Gift,
};

// ============================================
// COMPONENT
// ============================================

export function TransactionItem({
  transaction,
  onEdit,
  onDelete,
  showActions = true,
  selectable = false,
  selected = false,
  onSelect,
}: TransactionItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { getCategoryColor } = useCategories();

  const { profile } = useAuth();

  const isIncome = transaction.type === 'income';
  const categoryColor = getCategoryColor(transaction.category);
  
  // Get icon component for category
  const IconComponent = categoryIconMap[transaction.category] || Tag;

  // Format amount
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: profile?.currency || 'USD',
  }).format(transaction.amount);

  // Format date
  const formattedDate = format(new Date(transaction.date), 'MMM d, yyyy');

  return (
    <div
      className={cn(
        'group flex items-center gap-4 p-4 rounded-xl',
        'bg-white dark:bg-gray-800',
        'border border-gray-100 dark:border-gray-700',
        'transition-all duration-200',
        'hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600',
        'hover:scale-[1.01]'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Checkbox (bulk select mode) */}
      {selectable && (
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect?.(transaction.id)}
          onClick={(e) => e.stopPropagation()}
          className="w-4 h-4 rounded border-gray-300 text-emerald-600 cursor-pointer flex-shrink-0"
        />
      )}

      {/* Category Icon */}
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${categoryColor}20` }}
      >
        <IconComponent
          className="w-6 h-6"
          style={{ color: categoryColor }}
        />
      </div>

      {/* Transaction Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium text-gray-900 dark:text-white truncate">
            {transaction.description}
          </h4>
          <span
            className={cn(
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
              isIncome
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            )}
          >
            {isIncome ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
            {transaction.type}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {transaction.category}
          </span>
          <span className="text-gray-300 dark:text-gray-600">•</span>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {formattedDate}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="text-right">
        <p
          className={cn(
            'font-semibold text-lg',
            isIncome
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-red-600 dark:text-red-400'
          )}
        >
          {isIncome ? '+' : '-'}{formattedAmount}
        </p>
      </div>

      {/* Actions */}
      {showActions && (
        <div
          className={cn(
            'flex items-center gap-1 transition-opacity duration-200',
            isHovered ? 'opacity-100' : 'opacity-0'
          )}
        >
          {onEdit && (
            <button
              onClick={() => onEdit(transaction)}
              className={cn(
                'p-2 rounded-lg transition-colors',
                'text-gray-500 hover:text-blue-600 hover:bg-blue-50',
                'dark:text-gray-400 dark:hover:text-blue-400 dark:hover:bg-blue-900/20'
              )}
              aria-label="Edit transaction"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(transaction)}
              className={cn(
                'p-2 rounded-lg transition-colors',
                'text-gray-500 hover:text-red-600 hover:bg-red-50',
                'dark:text-gray-400 dark:hover:text-red-400 dark:hover:bg-red-900/20'
              )}
              aria-label="Delete transaction"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default TransactionItem;
