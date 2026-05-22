/**
 * Currency Exchange Rate Service
 * 
 * Fetches live exchange rates from a free API and caches them
 * in localStorage to avoid excessive requests.
 * 
 * API: https://open.er-api.com (no API key required)
 * Cache TTL: 1 hour
 */

// ============================================
// TYPES
// ============================================

interface ExchangeRateResponse {
  result: string;
  base_code: string;
  time_last_update_utc: string;
  rates: Record<string, number>;
}

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  lastUpdated: string;
  cachedAt: number; // timestamp
}

// ============================================
// CONSTANTS
// ============================================

const CACHE_KEY = 'pfms_exchange_rates';
const CACHE_TTL = 60 * 60 * 1000; // 1 hour in milliseconds

const API_BASE = 'https://open.er-api.com/v6/latest';

/**
 * Supported currencies with their symbols and names
 */
export const SUPPORTED_CURRENCIES: { code: string; name: string; symbol: string }[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh' },
];

// ============================================
// CACHE HELPERS
// ============================================

function getCachedRates(baseCurrency: string): CachedRates | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    const data: CachedRates = JSON.parse(cached);
    const isExpired = Date.now() - data.cachedAt > CACHE_TTL;
    const isSameBase = data.base === baseCurrency;

    if (isExpired || !isSameBase) return null;
    return data;
  } catch {
    return null;
  }
}

function setCachedRates(data: CachedRates): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // localStorage may be full or unavailable; silently fail
  }
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Fetch live exchange rates for a base currency
 * Results are cached for 1 hour
 */
export async function getExchangeRates(
  baseCurrency: string = 'USD'
): Promise<{ rates: Record<string, number>; lastUpdated: string } | null> {
  // Check cache first
  const cached = getCachedRates(baseCurrency);
  if (cached) {
    return { rates: cached.rates, lastUpdated: cached.lastUpdated };
  }

  // Fetch from API
  try {
    const response = await fetch(`${API_BASE}/${baseCurrency}`);
    if (!response.ok) throw new Error('Failed to fetch exchange rates');

    const data: ExchangeRateResponse = await response.json();

    if (data.result !== 'success') {
      throw new Error('API returned an error');
    }

    // Cache the results
    const cacheData: CachedRates = {
      base: baseCurrency,
      rates: data.rates,
      lastUpdated: data.time_last_update_utc,
      cachedAt: Date.now(),
    };
    setCachedRates(cacheData);

    return { rates: data.rates, lastUpdated: data.time_last_update_utc };
  } catch (err) {
    console.error('Error fetching exchange rates:', err);
    return null;
  }
}

/**
 * Convert an amount from one currency to another
 */
export function convertAmount(
  amount: number,
  rates: Record<string, number>,
  fromCurrency: string,
  toCurrency: string
): number {
  if (fromCurrency === toCurrency) return amount;

  const fromRate = rates[fromCurrency];
  const toRate = rates[toCurrency];

  if (!fromRate || !toRate) return amount;

  // Convert: amount in base → target
  // If rates are based on the same base, we can cross-convert
  return (amount / fromRate) * toRate;
}
