/**
 * Transaction Form Component
 * 
 * This component provides a form for creating and editing transactions.
 * It includes validation and supports both income and expense types.
 * 
 * Features:
 * - Amount input with currency formatting
 * - Type selection (income/expense)
 * - Category dropdown (dynamic based on type)
 * - Description input
 * - Date picker
 * - Form validation
 * - Submit loading state
 */

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Calendar } from '../ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { useCategories } from '../../hooks/useCategories';
import { useAuth } from '../../contexts/AuthContext';
import type { Transaction, TransactionType, CreateTransactionData } from '../../types';
import { cn } from '../../lib/utils';

// Currency symbol map
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  NGN: '₦',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CAD: 'C$',
};

// ============================================
// PROPS INTERFACE
// ============================================

interface TransactionFormProps {
  transaction?: Transaction | null;
  defaultType?: TransactionType;
  onSubmit: (data: CreateTransactionData) => void;
  onCancel?: () => void;
  loading?: boolean;
}

// ============================================
// COMPONENT
// ============================================

export function TransactionForm({
  transaction,
  defaultType = 'expense',
  onSubmit,
  onCancel,
  loading = false,
}: TransactionFormProps) {
  const { getCategoriesByType } = useCategories();
  const { profile } = useAuth();
  const currencySymbol = CURRENCY_SYMBOLS[profile?.currency || 'USD'] || '$';

  // Form state
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [errors, setErrors] = useState<{
    amount?: string;
    category?: string;
    description?: string;
  }>({});

  // Get available categories based on type
  const availableCategories = getCategoriesByType(type);

  // Initialize form with transaction data if editing
  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setAmount(transaction.amount.toString());
      setCategory(transaction.category);
      setDescription(transaction.description);
      setDate(new Date(transaction.date));
    }
  }, [transaction]);

  // Reset category when type changes (if current category is not valid)
  useEffect(() => {
    if (category && !availableCategories.includes(category)) {
      setCategory('');
    }
  }, [type, category, availableCategories]);

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: {
      amount?: string;
      category?: string;
      description?: string;
    } = {};

    if (!amount || parseFloat(amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    }

    if (!category) {
      newErrors.category = 'Please select a category';
    }

    if (!description.trim()) {
      newErrors.description = 'Please enter a description';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    onSubmit({
      amount: parseFloat(amount),
      type,
      category,
      description: description.trim(),
      date: date.toISOString().split('T')[0],
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type Selection */}
      <div className="space-y-2">
        <Label>Transaction Type</Label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType('income')}
            className={cn(
              'flex-1 py-2 px-4 rounded-lg border-2 font-medium transition-all',
              type === 'income'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                : 'border-gray-200 text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:text-gray-400'
            )}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => setType('expense')}
            className={cn(
              'flex-1 py-2 px-4 rounded-lg border-2 font-medium transition-all',
              type === 'expense'
                ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                : 'border-gray-200 text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:text-gray-400'
            )}
          >
            Expense
          </button>
        </div>
      </div>

      {/* Amount */}
      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">{currencySymbol}</span>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
            className={cn(
              'pl-10',
              errors.amount && 'border-red-500 focus-visible:ring-red-500'
            )}
            disabled={loading}
          />
        </div>
        {errors.amount && (
          <p className="text-sm text-red-500">{errors.amount}</p>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <Select
          value={category}
          onValueChange={(value) => {
            setCategory(value);
            if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
          }}
          disabled={loading}
        >
          <SelectTrigger
            className={cn(errors.category && 'border-red-500 focus:ring-red-500')}
          >
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            {availableCategories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.category && (
          <p className="text-sm text-red-500">{errors.category}</p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          type="text"
          placeholder="Enter description..."
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
          }}
          className={cn(
            errors.description && 'border-red-500 focus-visible:ring-red-500'
          )}
          disabled={loading}
        />
        {errors.description && (
          <p className="text-sm text-red-500">{errors.description}</p>
        )}
      </div>

      {/* Date */}
      <div className="space-y-2">
        <Label>Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-full justify-start text-left font-normal',
                !date && 'text-muted-foreground'
              )}
              disabled={loading}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, 'PPP') : 'Pick a date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(date) => date && setDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={loading}
          className={cn(
            'flex-1',
            type === 'income'
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-red-600 hover:bg-red-700'
          )}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </span>
          ) : transaction ? (
            'Update Transaction'
          ) : (
            'Add Transaction'
          )}
        </Button>
      </div>
    </form>
  );
}

export default TransactionForm;
