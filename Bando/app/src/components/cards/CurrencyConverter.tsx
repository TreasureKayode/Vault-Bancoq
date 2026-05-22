/**
 * Currency Converter Widget
 * 
 * A dashboard card that lets users see their total balance
 * converted to other currencies using live exchange rates.
 */

import { useState, useEffect, useCallback } from 'react';
import { ArrowRightLeft, RefreshCw, Globe, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { useAuth } from '../../contexts/AuthContext';
import { getExchangeRates, convertAmount, SUPPORTED_CURRENCIES } from '../../services/currency';

// ============================================
// PROPS
// ============================================

interface CurrencyConverterProps {
  balance: number;
}

// ============================================
// COMPONENT
// ============================================

export function CurrencyConverter({ balance }: CurrencyConverterProps) {
  const { profile } = useAuth();
  const baseCurrency = profile?.currency || 'USD';

  const [targetCurrency, setTargetCurrency] = useState(() => {
    // Default target = something different from base
    return baseCurrency === 'USD' ? 'NGN' : 'USD';
  });
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Fetch exchange rates
  const fetchRates = useCallback(async () => {
    setLoading(true);
    setError(false);

    const result = await getExchangeRates(baseCurrency);

    if (result) {
      setRates(result.rates);
      setLastUpdated(result.lastUpdated);
    } else {
      setError(true);
    }

    setLoading(false);
  }, [baseCurrency]);

  // Fetch on mount and when base currency changes
  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  // Compute converted amount
  const convertedAmount = rates
    ? convertAmount(balance, rates, baseCurrency, targetCurrency)
    : null;

  // Get exchange rate for display
  const exchangeRate = rates ? rates[targetCurrency] / (rates[baseCurrency] || 1) : null;

  // Format currency
  const fmt = (amount: number, currency: string) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  // Format last updated date
  const formatLastUpdated = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Filter out the base currency from the target options
  const targetOptions = SUPPORTED_CURRENCIES.filter((c) => c.code !== baseCurrency);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
          <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center">
            <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          Currency Converter
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading && !rates ? (
          <div className="flex items-center justify-center py-6 text-gray-500 dark:text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Loading exchange rates...
          </div>
        ) : error ? (
          <div className="text-center py-4">
            <p className="text-sm text-red-500 dark:text-red-400 mb-2">
              Failed to load exchange rates
            </p>
            <Button variant="outline" size="sm" onClick={fetchRates}>
              <RefreshCw className="w-3 h-3 mr-1" />
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Your balance */}
            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Your Balance</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">
                {fmt(balance, baseCurrency)}
              </p>
            </div>

            {/* Arrow */}
            <div className="flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5 text-gray-400" />
            </div>

            {/* Converted amount */}
            <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200/50 dark:border-purple-800/50">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-purple-600 dark:text-purple-400">Converted To</p>
                <Select value={targetCurrency} onValueChange={setTargetCurrency}>
                  <SelectTrigger className="w-28 h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {targetOptions.map((curr) => (
                      <SelectItem key={curr.code} value={curr.code}>
                        {curr.code} ({curr.symbol})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-lg font-bold text-purple-700 dark:text-purple-300">
                {convertedAmount !== null ? fmt(convertedAmount, targetCurrency) : '—'}
              </p>
            </div>

            {/* Exchange rate info */}
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>
                1 {baseCurrency} = {exchangeRate ? exchangeRate.toFixed(4) : '—'} {targetCurrency}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={fetchRates}
                disabled={loading}
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            {/* Last updated */}
            {lastUpdated && (
              <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                Rates updated: {formatLastUpdated(lastUpdated)}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default CurrencyConverter;
