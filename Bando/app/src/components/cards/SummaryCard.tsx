/**
 * Summary Card Component
 * 
 * This component displays a financial summary metric with an icon,
 * value, and optional trend indicator.
 * 
 * Features:
 * - Icon with colored background
 * - Large value display
 * - Label
 * - Trend indicator (optional)
 * - Hover animation
 */

import { TrendingUp, TrendingDown, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { cn } from '../../lib/utils';

// ============================================
// PROPS INTERFACE
// ============================================

interface SummaryCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
  iconBgColor?: string;
  trend?: {
    value: number;
    isPositive: boolean;
    label: string;
  };
  className?: string;
}

// ============================================
// COMPONENT
// ============================================

export function SummaryCard({
  title,
  value,
  icon: Icon,
  iconColor = 'text-emerald-600',
  iconBgColor = 'bg-emerald-100',
  trend,
  className,
}: SummaryCardProps) {
  return (
    <Card className={cn(
      'overflow-hidden transition-all duration-300',
      'hover:shadow-lg hover:-translate-y-1',
      className
    )}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          {/* Icon */}
          <div className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center',
            iconBgColor,
            'dark:opacity-90'
          )}>
            <Icon className={cn('w-6 h-6', iconColor)} />
          </div>

          {/* Trend (if provided) */}
          {trend && (
            <div className={cn(
              'flex items-center gap-1 text-sm font-medium',
              trend.isPositive ? 'text-emerald-600' : 'text-red-600'
            )}>
              {trend.isPositive ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>{trend.value}%</span>
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mt-4">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {title}
          </p>
        </div>

        {/* Trend Label */}
        {trend && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {trend.label}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default SummaryCard;
