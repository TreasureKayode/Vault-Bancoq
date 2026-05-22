/**
 * Income vs Expense Bar Chart Component
 * 
 * This component displays a bar chart comparing income and expenses over time.
 * It uses Recharts for rendering and includes a custom tooltip.
 * 
 * Features:
 * - Grouped bar chart (income vs expense)
 * - Monthly data display
 * - Custom tooltip with detailed info
 * - Legend
 * - Empty state when no data
 */

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { MonthlyData } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

// Currency symbol map
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', NGN: '₦', EUR: '€', GBP: '£', JPY: '¥', CAD: 'C$',
};

// ============================================
// PROPS INTERFACE
// ============================================

interface IncomeExpenseBarChartProps {
  data: MonthlyData[];
}

// ============================================
// CUSTOM TOOLTIP
// ============================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  label?: string;
  currencySymbol?: string;
}

function CustomTooltip({ active, payload, label, currencySymbol = '$' }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const income = payload.find((p) => p.name === 'Income')?.value || 0;
    const expenses = payload.find((p) => p.name === 'Expenses')?.value || 0;
    const balance = income - expenses;

    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <p className="font-medium text-gray-900 dark:text-white mb-2">{label}</p>
        
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              Income
            </span>
            <span className="text-sm font-medium text-emerald-600">
              +{currencySymbol}{income.toLocaleString()}
            </span>
          </div>
          
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              Expenses
            </span>
            <span className="text-sm font-medium text-red-600">
              -{currencySymbol}{expenses.toLocaleString()}
            </span>
          </div>
          
          <div className="border-t border-gray-200 dark:border-gray-700 pt-1 mt-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Balance
              </span>
              <span className={`text-sm font-bold ${balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {balance >= 0 ? '+' : '-'}{currencySymbol}{Math.abs(balance).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

// ============================================
// COMPONENT
// ============================================

export function IncomeExpenseBarChart({ data }: IncomeExpenseBarChartProps) {
  const { profile } = useAuth();
  const sym = CURRENCY_SYMBOLS[profile?.currency || 'USD'] || '$';
  // Handle empty data
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <p className="text-lg font-medium">No data available</p>
          <p className="text-sm">Add transactions to see the chart</p>
        </div>
      </div>
    );
  }

  // Format data for display
  const formattedData = data.map((item) => ({
    ...item,
    income: item.income,
    expenses: item.expenses,
  }));

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={formattedData}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e5e7eb"
            className="dark:stroke-gray-700"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            tick={{ fill: '#6b7280', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
            className="dark:text-gray-400"
          />
          <YAxis
            tick={{ fill: '#6b7280', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${sym}${value >= 1000 ? `${value / 1000}k` : value}`}
            className="dark:text-gray-400"
          />
          <Tooltip content={<CustomTooltip currencySymbol={sym} />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            formatter={(value: string) => (
              <span className="text-gray-700 dark:text-gray-300">
                {value}
              </span>
            )}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="#10B981"
            radius={[4, 4, 0, 0]}
            animationDuration={800}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="#EF4444"
            radius={[4, 4, 0, 0]}
            animationDuration={800}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default IncomeExpenseBarChart;
