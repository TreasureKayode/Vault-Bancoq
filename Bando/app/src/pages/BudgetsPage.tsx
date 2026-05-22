/**
 * Budgets Page
 * 
 * This page allows users to manage their monthly spending limits per category.
 * It provides a standalone view of budget limits outside of Settings.
 */

import { useState } from 'react';
import { Target, Loader2, X as XIcon, Info } from 'lucide-react';
import { useBudgets } from '../hooks/useBudgets';
import { EXPENSE_CATEGORIES } from '../hooks/useCategories';
import { useToast } from '../contexts/ToastContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { BudgetProgressCard } from '../components/cards/BudgetProgressCard';

// ============================================
// COMPONENT
// ============================================

export function BudgetsPage() {
  const { budgets, budgetProgress, loading, setBudget, removeBudget } = useBudgets();
  const { showError } = useToast();
  const [budgetInputs, setBudgetInputs] = useState<Record<string, string>>({});
  const [savingBudget, setSavingBudget] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          Budget Management
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Set monthly spending limits for each expense category and track your progress.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form to Manage Budgets */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Category Limits
              </CardTitle>
              <CardDescription>
                Set a monthly spending limit for each category. You will receive alerts when you approach or exceed these limits.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {EXPENSE_CATEGORIES.map((cat) => {
                const existingBudget = budgets.find((b) => b.category === cat.name);
                const inputValue = budgetInputs[cat.name] ?? (existingBudget ? String(existingBudget.monthly_limit) : '');
                const isSaving = savingBudget === cat.name;

                return (
                  <div key={cat.name} className="flex items-center gap-3">
                    {/* Category color dot and name */}
                    <div className="flex items-center gap-2 w-32 flex-shrink-0">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                        {cat.name}
                      </span>
                    </div>

                    {/* Limit input */}
                    <Input
                      type="number"
                      min="0"
                      step="100"
                      placeholder="No limit set"
                      value={inputValue}
                      onChange={(e) =>
                        setBudgetInputs((prev) => ({ ...prev, [cat.name]: e.target.value }))
                      }
                      className="max-w-[160px]"
                    />

                    {/* Save button */}
                    <Button
                      size="sm"
                      disabled={isSaving || !inputValue || (existingBudget && String(existingBudget.monthly_limit) === inputValue)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                      onClick={async () => {
                        const amount = parseFloat(inputValue);
                        if (isNaN(amount) || amount <= 0) {
                          showError('Enter a valid amount greater than 0');
                          return;
                        }
                        setSavingBudget(cat.name);
                        await setBudget(cat.name, amount);
                        setSavingBudget(null);
                      }}
                    >
                      {isSaving ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        'Save'
                      )}
                    </Button>

                    {/* Remove button (only if budget exists) */}
                    {existingBudget && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 px-2"
                        onClick={async () => {
                          await removeBudget(existingBudget.id);
                          setBudgetInputs((prev) => {
                            const updated = { ...prev };
                            delete updated[cat.name];
                            return updated;
                          });
                        }}
                      >
                        <XIcon className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Progress Overview */}
        <div className="space-y-6">
          <BudgetProgressCard budgetProgress={budgetProgress} loading={loading} />

          {/* Info Card */}
          <Card className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4 flex gap-3">
              <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-300">
                <p className="font-semibold mb-1">How Budgets Work</p>
                <p>
                  Budgets reset automatically on the 1st of every month. Your progress is calculated based on current month transactions.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default BudgetsPage;
