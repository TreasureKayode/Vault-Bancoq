/**
 * Monthly Spending Insights Component
 * 
 * Analyzes the user's spending for the current month and provides
 * actionable advice on the highest expense categories.
 */

import { useMemo, useState } from 'react';
import { 
  Lightbulb, 
  TrendingDown, 
  AlertTriangle, 
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight 
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { useAuth } from '../../contexts/AuthContext';
import type { Transaction } from '../../types';

// ============================================
// SPENDING ADVICE MAP
// ============================================

const CATEGORY_ADVICE: Record<string, string[]> = {
  Food: [
    'Try meal prepping on weekends — it can cut food costs by up to 40%.',
    'Set a weekly grocery budget and stick to a shopping list.',
    'Cook more at home and limit eating out to once a week.',
  ],
  Transport: [
    'Consider carpooling or public transport for daily commutes.',
    'Combine errands into one trip to save on fuel.',
    'Look into monthly transit passes for regular routes.',
  ],
  Bills: [
    'Review subscriptions you might not be using anymore.',
    'Switch to energy-efficient appliances to lower utility bills.',
    'Negotiate better rates with your service providers.',
  ],
  Entertainment: [
    'Set a monthly entertainment budget and track it separately.',
    'Look for free events and activities in your area.',
    'Share streaming subscriptions with family or friends.',
  ],
  Shopping: [
    'Wait 48 hours before making non-essential purchases.',
    'Create a wish list and buy items only during sales.',
    'Unsubscribe from store newsletters to reduce impulse buying.',
  ],
  Health: [
    'Check if your insurance covers preventive care to avoid surprise bills.',
    'Buy generic medications instead of brand names.',
    'Invest in prevention — regular exercise saves on medical costs long-term.',
  ],
  Education: [
    'Look for free online courses and open educational resources.',
    'Apply for scholarships and grants for paid courses.',
    'Buy used textbooks or use digital versions.',
  ],
  Housing: [
    'Consider refinancing if interest rates have dropped.',
    'Reduce energy costs with simple changes like LED bulbs and insulation.',
    'Review your rent — research comparable rates in your area.',
  ],
  Insurance: [
    'Compare insurance quotes annually to find better deals.',
    'Bundle multiple policies for discounts.',
    'Raise your deductible to lower your premium if you have emergency savings.',
  ],
  Savings: [
    'Great job saving! Keep it up and consider automating your savings.',
    'Look into high-yield savings accounts for better returns.',
    'Set specific savings goals to stay motivated.',
  ],
  Other: [
    'Track these expenses more closely — categorize them for better insight.',
    'Review miscellaneous spending monthly to spot unnecessary costs.',
    'Allocate a fixed amount for unplanned expenses each month.',
  ],
};

function getAdvice(category: string): string {
  const advice = CATEGORY_ADVICE[category] || CATEGORY_ADVICE['Other'];
  // Pick a consistent advice based on current month so it doesn't change on re-render
  const monthIndex = new Date().getMonth();
  return advice[monthIndex % advice.length];
}

// ============================================
// PROPS
// ============================================

interface MonthlyInsightsProps {
  transactions: Transaction[];
}

// ============================================
// COMPONENT
// ============================================

export function MonthlyInsights({ transactions }: MonthlyInsightsProps) {
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month, -1 = last month, etc.
  const { profile } = useAuth();
  const userCurrency = profile?.currency || 'USD';

  // Compute available months that have expense data
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    transactions.forEach(t => {
      if (t.type === 'expense') {
        const d = new Date(t.date);
        months.add(`${d.getFullYear()}-${d.getMonth()}`);
      }
    });
    return Array.from(months).sort().reverse(); // newest first
  }, [transactions]);

  // Analyze the selected month's expenses
  const insights = useMemo(() => {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const targetMonth = target.getMonth();
    const targetYear = target.getFullYear();
    const dayOfMonth = monthOffset === 0 ? now.getDate() : new Date(targetYear, targetMonth + 1, 0).getDate();

    // Filter to selected month's expenses only
    const monthExpenses = transactions.filter((t) => {
      const d = new Date(t.date);
      return (
        t.type === 'expense' &&
        d.getMonth() === targetMonth &&
        d.getFullYear() === targetYear
      );
    });

    if (monthExpenses.length === 0) return null;

    const totalSpent = monthExpenses.reduce((sum, t) => sum + t.amount, 0);

    // Group by category
    const byCategory: Record<string, number> = {};
    monthExpenses.forEach((t) => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    });

    // Sort categories by amount (largest first)
    const sorted = Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: Math.round((amount / totalSpent) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);

    const topCategory = sorted[0];
    const isLateMonth = dayOfMonth >= 20;
    const monthName = target.toLocaleString('default', { month: 'long', year: 'numeric' });

    return {
      totalSpent,
      topCategory,
      allCategories: sorted,
      isLateMonth,
      monthName,
    };
  }, [transactions, monthOffset]);

  // Can we navigate further back? Check if there's data
  const canGoBack = useMemo(() => {
    const target = new Date();
    target.setMonth(target.getMonth() + monthOffset - 1);
    const key = `${target.getFullYear()}-${target.getMonth()}`;
    return availableMonths.includes(key);
  }, [monthOffset, availableMonths]);

  const canGoForward = monthOffset < 0;

  // If no expense data exists at all, hide the card entirely
  if (availableMonths.length === 0) return null;
  if (dismissed) return null;

  // If insights is null, the selected month has no expense data
  // Show a friendly empty state with navigation still available
  if (!insights) {
    const targetLabel = new Date(
      new Date().getFullYear(),
      new Date().getMonth() + monthOffset,
      1
    ).toLocaleString('default', { month: 'long', year: 'numeric' });

    return (
      <Card className="border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              {targetLabel} Spending Insights
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400" onClick={() => setMonthOffset(o => o - 1)} disabled={!canGoBack} title="Previous month"><ChevronLeft className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400" onClick={() => setMonthOffset(o => o + 1)} disabled={!canGoForward} title="Next month"><ChevronRight className="w-4 h-4" /></Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400" onClick={() => setDismissed(true)}><X className="w-4 h-4" /></Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            No expense data for {targetLabel}. Use the arrows to navigate to a month with data.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { totalSpent, topCategory, allCategories, isLateMonth, monthName } = insights;

  // Format currency

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: userCurrency }).format(n);

  return (
    <Card className="border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
              <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            {monthName ? `${monthName} Spending Insights` : 'Spending Insights'}
          </CardTitle>
          <div className="flex items-center gap-1">
            {/* Previous month */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/50"
              onClick={() => setMonthOffset(o => o - 1)}
              disabled={!canGoBack}
              title="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {/* Next month */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/50"
              onClick={() => setMonthOffset(o => o + 1)}
              disabled={!canGoForward}
              title="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            {/* Dismiss */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-amber-600 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/50"
              onClick={() => setDismissed(true)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Top spending alert */}
        <div className="flex items-start gap-3 p-3 rounded-lg bg-white/60 dark:bg-gray-900/40">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold text-gray-900 dark:text-white text-sm">
              Biggest expense: <span className="text-amber-700 dark:text-amber-300">{topCategory.category}</span>
              {' '}— {fmt(topCategory.amount)} ({topCategory.percentage}% of spending)
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              You've spent {fmt(totalSpent)} total this month.
              {isLateMonth && ' The month is almost over — good time to review!'}
            </p>
          </div>
        </div>

        {/* Advice */}
        <div className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/50">
          <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-emerald-800 dark:text-emerald-300 text-sm">
              💡 Tip to reduce {topCategory.category} spending:
            </p>
            <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
              {getAdvice(topCategory.category)}
            </p>
          </div>
        </div>

        {/* Expandable breakdown */}
        {allCategories.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="w-full text-amber-700 dark:text-amber-400 hover:bg-amber-100/50 dark:hover:bg-amber-900/30"
            >
              {expanded ? 'Hide' : 'View'} full breakdown
              {expanded ? (
                <ChevronUp className="w-4 h-4 ml-1" />
              ) : (
                <ChevronDown className="w-4 h-4 ml-1" />
              )}
            </Button>

            {expanded && (
              <div className="space-y-2">
                {allCategories.map(({ category, amount, percentage }) => (
                  <div key={category} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {category}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {fmt(amount)} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default MonthlyInsights;
