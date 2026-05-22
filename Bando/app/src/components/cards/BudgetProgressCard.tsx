/**
 * Budget Progress Card Component
 * 
 * Displays spending progress bars for each budgeted category.
 * Shows green → yellow (80%) → red (100%) visual indicators.
 */

import { useNavigate } from 'react-router-dom';
import { Target, AlertTriangle, CheckCircle2, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { useAuth } from '../../contexts/AuthContext';
import type { BudgetProgress } from '../../types';

// ============================================
// PROPS
// ============================================

interface BudgetProgressCardProps {
  budgetProgress: BudgetProgress[];
  loading?: boolean;
}

// ============================================
// COMPONENT
// ============================================

export function BudgetProgressCard({ budgetProgress, loading }: BudgetProgressCardProps) {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const userCurrency = profile?.currency || 'USD';

  // Format currency
  const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: userCurrency }).format(n);

  // Get progress bar color based on percentage
  const getBarColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 80) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  // Get status icon based on percentage
  const getStatusIcon = (progress: BudgetProgress) => {
    if (progress.isOver) {
      return <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />;
    }
    if (progress.isWarning) {
      return <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />;
    }
    return <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />;
  };

  // Get status text
  const getStatusText = (progress: BudgetProgress) => {
    if (progress.isOver) {
      return `Over budget by ${fmt(progress.spent - progress.limit)}`;
    }
    if (progress.isWarning) {
      return `${fmt(progress.limit - progress.spent)} remaining — approaching limit!`;
    }
    return `${fmt(progress.limit - progress.spent)} remaining`;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-gray-500 dark:text-gray-400">
          Loading budgets...
        </CardContent>
      </Card>
    );
  }

  if (budgetProgress.length === 0) {
    return null; // Don't render if no budgets set
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
              <Target className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            Monthly Budgets
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/settings')}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <Settings className="w-4 h-4 mr-1" />
            Manage
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {budgetProgress.map((progress) => (
          <div key={progress.category} className="space-y-2">
            {/* Category name and amount */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStatusIcon(progress)}
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {progress.category}
                </span>
              </div>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {fmt(progress.spent)} / {fmt(progress.limit)}
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${getBarColor(progress.percentage)}`}
                style={{ width: `${Math.min(progress.percentage, 100)}%` }}
              />
            </div>

            {/* Status text */}
            <p className={`text-xs ${
              progress.isOver ? 'text-red-600 dark:text-red-400 font-medium' :
              progress.isWarning ? 'text-amber-600 dark:text-amber-400' :
              'text-gray-500 dark:text-gray-400'
            }`}>
              {getStatusText(progress)}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default BudgetProgressCard;
