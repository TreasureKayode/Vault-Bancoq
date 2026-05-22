/**
 * Expense Pie Chart Component
 * 
 * This component displays a pie chart showing expense distribution by category.
 * It uses Recharts for rendering and includes a custom legend.
 * 
 * Features:
 * - Interactive pie chart with hover effects
 * - Custom tooltip
 * - Legend with category names and amounts
 * - Empty state when no data
 */

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { CategoryBreakdown } from '../../types';
import { useAuth } from '../../contexts/AuthContext';

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', NGN: '₦', EUR: '€', GBP: '£', JPY: '¥', CAD: 'C$',
};

// ============================================
// PROPS INTERFACE
// ============================================

interface ExpensePieChartProps {
  data: CategoryBreakdown[];
}

// ============================================
// CUSTOM TOOLTIP
// ============================================

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: CategoryBreakdown;
  }>;
}

function CustomTooltip({ active, payload, currencySymbol = '$' }: CustomTooltipProps & { currencySymbol?: string }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
        <p className="font-medium text-gray-900 dark:text-white">{data.category}</p>
        <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
          {currencySymbol}{data.amount.toLocaleString()}
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {data.percentage.toFixed(1)}% of total
        </p>
      </div>
    );
  }
  return null;
}

// ============================================
// COMPONENT
// ============================================

export function ExpensePieChart({ data }: ExpensePieChartProps) {
  const { profile } = useAuth();
  const sym = CURRENCY_SYMBOLS[profile?.currency || 'USD'] || '$';
  // Handle empty data
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <p className="text-lg font-medium">No expense data</p>
          <p className="text-sm">Add expenses to see the breakdown</p>
        </div>
      </div>
    );
  }

  // Prepare data for Recharts
  const chartData = data.map((item) => ({
    name: item.category,
    value: item.amount,
    ...item,
  }));

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            animationBegin={0}
            animationDuration={800}
          >
            {chartData.map((item, index) => (
              <Cell
                key={`cell-${index}`}
                fill={item.color}
                strokeWidth={2}
                stroke="#fff"
                className="dark:stroke-gray-800"
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip currencySymbol={sym} />} />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value: string) => (
              <span className="text-gray-700 dark:text-gray-300">
                {value}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ExpensePieChart;
