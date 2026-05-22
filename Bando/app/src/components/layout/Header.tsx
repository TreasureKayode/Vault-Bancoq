/**
 * Header Component
 * 
 * This component provides the top navigation bar for the application.
 * It includes the mobile menu toggle, page title, theme toggle, notifications, and user avatar.
 */

import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon, Bell, TrendingDown, AlertTriangle, Lightbulb, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { useAuth } from '../../contexts/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { cn } from '../../lib/utils';

// ============================================
// PAGE TITLES
// ============================================

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

// ============================================
// SPENDING TIPS
// ============================================

const CATEGORY_TIPS: Record<string, string> = {
  Food: 'Try meal prepping to cut food costs by up to 40%.',
  Transport: 'Consider carpooling or public transport to save.',
  Bills: 'Review subscriptions you might not be using.',
  Entertainment: 'Set a monthly entertainment budget and track it.',
  Shopping: 'Wait 48 hours before non-essential purchases.',
  Health: 'Check if your insurance covers preventive care.',
  Education: 'Look for free online courses and resources.',
  Housing: 'Review your energy usage for potential savings.',
  Insurance: 'Compare quotes annually for better rates.',
  Other: 'Categorize these expenses for better tracking.',
};

// ============================================
// NOTIFICATION TYPE
// ============================================

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'tip';
  icon: typeof AlertTriangle;
}

// ============================================
// PROPS INTERFACE
// ============================================

interface HeaderProps {
  onMenuToggle: () => void;
}

// ============================================
// COMPONENT
// ============================================

export function Header({ onMenuToggle }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { profile, user } = useAuth();
  const { transactions } = useTransactions();
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  // Get current page title
  const pageTitle = PAGE_TITLES[location.pathname] || 'Personal Finance';

  // Get user initials for avatar
  const getUserInitials = () => {
    if (profile?.full_name) {
      return profile.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return user?.email?.slice(0, 2).toUpperCase() || 'U';
  };

  const notifications: Notification[] = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const items: Notification[] = [];
    const fmt = (n: number) =>
      new Intl.NumberFormat('en-US', { style: 'currency', currency: profile?.currency || 'USD' }).format(n);

    // Filter current month expenses
    const monthExpenses = transactions.filter((t) => {
      const d = new Date(t.date);
      return t.type === 'expense' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const monthIncome = transactions.filter((t) => {
      const d = new Date(t.date);
      return t.type === 'income' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const totalExpenses = monthExpenses.reduce((s, t) => s + t.amount, 0);
    const totalIncome = monthIncome.reduce((s, t) => s + t.amount, 0);

    if (monthExpenses.length > 0) {
      // Group by category
      const byCategory: Record<string, number> = {};
      monthExpenses.forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });

      const sorted = Object.entries(byCategory).sort(([, a], [, b]) => b - a);
      const [topCat, topAmt] = sorted[0];
      const pct = Math.round((topAmt / totalExpenses) * 100);

      // Top spending category alert
      items.push({
        id: 'top-spend',
        title: `${topCat} is your #1 expense`,
        message: `You've spent ${fmt(topAmt)} on ${topCat} (${pct}% of spending this month).`,
        type: 'warning',
        icon: AlertTriangle,
      });

      // Tip for top category
      const tip = CATEGORY_TIPS[topCat] || CATEGORY_TIPS['Other'];
      items.push({
        id: 'tip-spend',
        title: `💡 Tip: Reduce ${topCat} spending`,
        message: tip,
        type: 'tip',
        icon: Lightbulb,
      });

      // Overspending warning
      if (totalIncome > 0 && totalExpenses > totalIncome * 0.8) {
        items.push({
          id: 'overspend',
          title: 'Spending alert!',
          message: `You've spent ${Math.round((totalExpenses / totalIncome) * 100)}% of your income this month. Consider cutting back.`,
          type: 'warning',
          icon: TrendingDown,
        });
      }

      // Second category if significant
      if (sorted.length >= 2) {
        const [cat2, amt2] = sorted[1];
        const pct2 = Math.round((amt2 / totalExpenses) * 100);
        if (pct2 >= 20) {
          items.push({
            id: 'second-spend',
            title: `${cat2} spending is also high`,
            message: `${fmt(amt2)} spent on ${cat2} (${pct2}% of total).`,
            type: 'info',
            icon: AlertTriangle,
          });
        }
      }
    } else {
      items.push({
        id: 'no-data',
        title: 'Start tracking expenses',
        message: 'Add your first expense to get spending insights and tips here.',
        type: 'info',
        icon: Lightbulb,
      });
    }

    return items;
  }, [transactions]);

  const activeNotifications = notifications.filter((n) => !dismissedIds.has(n.id));
  const notifCount = activeNotifications.length;

  const dismissNotification = (id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
  };

  const clearAll = () => {
    setDismissedIds(new Set(notifications.map((n) => n.id)));
  };

  const getTypeStyles = (type: Notification['type']) => {
    switch (type) {
      case 'warning':
        return 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800';
      case 'tip':
        return 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800';
      default:
        return 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800';
    }
  };

  const getIconColor = (type: Notification['type']) => {
    switch (type) {
      case 'warning':
        return 'text-amber-600 dark:text-amber-400';
      case 'tip':
        return 'text-emerald-600 dark:text-emerald-400';
      default:
        return 'text-blue-600 dark:text-blue-400';
    }
  };

  return (
    <header className={cn(
      'sticky top-0 z-30 h-16',
      'bg-white/80 dark:bg-gray-900/80 backdrop-blur-md',
      'border-b border-gray-200 dark:border-gray-800'
    )}>
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        {/* Left Section - Menu Toggle & Title */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuToggle}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            {pageTitle}
          </h1>
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="relative"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <Sun className={cn(
              'w-5 h-5 transition-all duration-300',
              theme === 'dark' ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
            )} />
            <Moon className={cn(
              'w-5 h-5 absolute transition-all duration-300',
              theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
            )} />
          </Button>

          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {notifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                    {notifCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-80 p-0 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                  Notifications
                </h3>
                {notifCount > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto">
                {activeNotifications.length > 0 ? (
                  activeNotifications.map((notif) => {
                    const Icon = notif.icon;
                    return (
                      <div
                        key={notif.id}
                        className={cn(
                          'px-4 py-3 border-b last:border-b-0 border-gray-100 dark:border-gray-800',
                          getTypeStyles(notif.type)
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <Icon className={cn('w-4 h-4 mt-0.5 flex-shrink-0', getIconColor(notif.type))} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {notif.title}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                              {notif.message}
                            </p>
                          </div>
                          <button
                            onClick={() => dismissNotification(notif.id)}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 flex-shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="px-4 py-8 text-center">
                    <Bell className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      All caught up!
                    </p>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* User Avatar */}
          <Avatar
            className="w-8 h-8 ml-2 cursor-pointer hover:ring-2 hover:ring-emerald-500 transition-all"
            onClick={() => navigate('/settings')}
          >
            <AvatarImage src={profile?.avatar_url} alt={profile?.full_name || 'User'} />
            <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 text-sm">
              {getUserInitials()}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}

export default Header;

