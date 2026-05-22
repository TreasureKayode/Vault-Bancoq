/**
 * Dashboard Page
 * 
 * This is the main dashboard page that displays financial summaries,
 * charts, and recent transactions.
 * 
 * Features:
 * - Summary cards (balance, income, expenses)
 * - Expense breakdown pie chart
 * - Income vs expense bar chart
 * - Recent transactions list
 * - Quick action buttons
 */

import { useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Plus,
  ArrowRight
} from 'lucide-react';
import { useTransactions } from '../hooks/useTransactions';
import { useBudgets } from '../hooks/useBudgets';
import { useCategories } from '../hooks/useCategories';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { SummaryCard } from '../components/cards/SummaryCard';
import { BudgetProgressCard } from '../components/cards/BudgetProgressCard';
import { CurrencyConverter } from '../components/cards/CurrencyConverter';
import { ExpensePieChart } from '../components/charts/ExpensePieChart';
import { IncomeExpenseBarChart } from '../components/charts/IncomeExpenseBarChart';
import { TransactionItem } from '../components/cards/TransactionItem';
import { MonthlyInsights } from '../components/cards/MonthlyInsights';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import type { CategoryBreakdown, MonthlyData } from '../types';

// ============================================
// COMPONENT
// ============================================

export function DashboardPage() {
  const navigate = useNavigate();
  const { 
    totalIncome, 
    totalExpenses, 
    balance, 
    recentTransactions,
    transactions 
  } = useTransactions();
  const { budgetProgress, loading: budgetsLoading } = useBudgets(transactions);
  const { getCategoryColor } = useCategories();
  const { profile } = useAuth();
  const { showWarning } = useToast();
  const userCurrency = profile?.currency || 'USD';

  // Show toast warnings for budgets approaching/exceeding limits
  useEffect(() => {
    if (budgetProgress.length === 0) return;

    budgetProgress.forEach((bp) => {
      if (bp.isOver) {
        showWarning(`⚠️ You've exceeded your ${bp.category} budget! (${bp.percentage}%)`);
      } else if (bp.isWarning) {
        showWarning(`${bp.category} spending is at ${bp.percentage}% of your budget.`);
      }
    });
    // Only trigger once when budgetProgress data loads/changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [budgetProgress.length]);

  // Calculate expense breakdown by category
  const expenseBreakdown: CategoryBreakdown[] = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const total = expenses.reduce((sum, t) => sum + t.amount, 0);
    
    // Group by category
    const byCategory = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    // Convert to array with percentages
    return Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        color: getCategoryColor(category),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, getCategoryColor]);

  // Calculate monthly income vs expenses
  const monthlyData: MonthlyData[] = useMemo(() => {
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      return {
        month: date.toLocaleString('default', { month: 'short' }),
        year: date.getFullYear(),
        monthIndex: date.getMonth(),
      };
    }).reverse();

    return last6Months.map(({ month, year, monthIndex }) => {
      const monthTransactions = transactions.filter((t) => {
        const tDate = new Date(t.date);
        return tDate.getMonth() === monthIndex && tDate.getFullYear() === year;
      });

      const income = monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const expenses = monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      return { month, income, expenses };
    });
  }, [transactions]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: userCurrency,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Dashboard
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            Overview of your financial status
          </p>
        </div>
        
        {/* Quick Actions */}
        <div className="flex gap-2">
          <Button
            onClick={() => navigate('/transactions?action=add&type=income')}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Income
          </Button>
          <Button
            onClick={() => navigate('/transactions?action=add&type=expense')}
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Expense
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard
          title="Total Balance"
          value={formatCurrency(balance)}
          icon={Wallet}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          trend={{
            value: 12.5,
            isPositive: true,
            label: 'vs last month',
          }}
        />
        <SummaryCard
          title="Total Income"
          value={formatCurrency(totalIncome)}
          icon={TrendingUp}
          iconColor="text-emerald-600"
          iconBgColor="bg-emerald-100"
          trend={{
            value: 8.2,
            isPositive: true,
            label: 'vs last month',
          }}
        />
        <SummaryCard
          title="Total Expenses"
          value={formatCurrency(totalExpenses)}
          icon={TrendingDown}
          iconColor="text-red-600"
          iconBgColor="bg-red-100"
          trend={{
            value: 5.1,
            isPositive: false,
            label: 'vs last month',
          }}
        />
      </div>

      {/* Monthly Spending Insights */}
      <MonthlyInsights transactions={transactions} />

      {/* Budget Progress */}
      <BudgetProgressCard budgetProgress={budgetProgress} loading={budgetsLoading} />

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              Expense Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ExpensePieChart data={expenseBreakdown} />
          </CardContent>
        </Card>

        {/* Income vs Expenses */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              Income vs Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <IncomeExpenseBarChart data={monthlyData} />
          </CardContent>
        </Card>
      </div>

      {/* Currency Converter */}
      <CurrencyConverter balance={balance} />

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
            Recent Transactions
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/transactions')}
            className="text-emerald-600 hover:text-emerald-700"
          >
            View All
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </CardHeader>
        <CardContent>
          {recentTransactions.length > 0 ? (
            <div className="space-y-3">
              {recentTransactions.map((transaction) => (
                <TransactionItem
                  key={transaction.id}
                  transaction={transaction}
                  showActions={false}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p className="text-lg font-medium">No transactions yet</p>
              <p className="text-sm">Add your first transaction to get started</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default DashboardPage;
