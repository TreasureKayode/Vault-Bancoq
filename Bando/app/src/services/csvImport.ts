/**
 * CSV Import Service
 * 
 * Parses CSV bank statement files and converts them into
 * transaction data ready to be saved to Supabase.
 * 
 * Supports common Nigerian bank CSV formats.
 */

import type { CreateTransactionData } from '../types';

// ============================================
// TYPES
// ============================================

export interface CSVRow {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  rawRow: string[];
}

export interface CSVParseResult {
  rows: CSVRow[];
  errors: string[];
  totalRows: number;
}

// ============================================
// HELPERS
// ============================================

/**
 * Detect if a value looks like a debit/credit indicator
 */
function detectType(value: string): 'income' | 'expense' {
  const v = value.toLowerCase().trim();
  if (
    v.includes('credit') || v.includes('cr') || v === 'in' ||
    v.includes('deposit') || v.includes('refund') || v.includes('salary')
  ) {
    return 'income';
  }
  return 'expense';
}

/**
 * Parse a date string into YYYY-MM-DD format
 */
function parseDate(raw: string): string | null {
  const cleaned = raw.trim();

  // Try standard formats: DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD
  const patterns = [
    // DD/MM/YYYY or DD-MM-YYYY
    { regex: /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/, fn: (m: RegExpMatchArray) => `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` },
    // YYYY-MM-DD
    { regex: /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/, fn: (m: RegExpMatchArray) => `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}` },
    // DD MMM YYYY (e.g. 03 Mar 2024)
    { regex: /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/, fn: (m: RegExpMatchArray) => {
      const months: Record<string, string> = { jan:'01', feb:'02', mar:'03', apr:'04', may:'05', jun:'06', jul:'07', aug:'08', sep:'09', oct:'10', nov:'11', dec:'12' };
      return `${m[3]}-${months[m[2].toLowerCase()] || '01'}-${m[1].padStart(2,'0')}`;
    }},
  ];

  for (const { regex, fn } of patterns) {
    const match = cleaned.match(regex);
    if (match) {
      const result = fn(match);
      if (!isNaN(Date.parse(result))) return result;
    }
  }

  // Last resort: try native Date parsing
  const d = new Date(cleaned);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }

  return null;
}

/**
 * Parse amount — removes currency symbols and commas
 */
function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[₦$€£,\s]/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : Math.abs(num);
}

/**
 * Parse a raw CSV string into an array of string arrays
 */
function parseCSVText(text: string): string[][] {
  const lines = text.trim().split('\n');
  return lines.map(line => {
    // Handle quoted fields (e.g. "John, Jr.")
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
      else { current += ch; }
    }
    result.push(current.trim());
    return result;
  });
}

/**
 * Auto-detect column indices from headers
 */
function detectColumns(headers: string[]): {
  dateIdx: number; descIdx: number; amountIdx: number;
  creditIdx: number; debitIdx: number; typeIdx: number;
} {
  const h = headers.map(h => h.toLowerCase().replace(/[^a-z]/g, ''));
  const find = (...terms: string[]) => h.findIndex(col => terms.some(t => col.includes(t)));

  return {
    dateIdx:   find('date', 'valuedate', 'transdate'),
    descIdx:   find('description', 'narration', 'details', 'remark', 'particulars'),
    amountIdx: find('amount', 'transactionamount'),
    creditIdx: find('credit', 'creditsngn', 'deposit'),
    debitIdx:  find('debit', 'debitsngn', 'withdrawal'),
    typeIdx:   find('type', 'drcrflag', 'drcr'),
  };
}

// ============================================
// MAIN PARSE FUNCTION
// ============================================

/**
 * Parse a CSV file and return structured transaction rows
 */
export function parseCSV(text: string): CSVParseResult {
  const errors: string[] = [];
  const rows: CSVRow[] = [];
  const rawRows = parseCSVText(text);

  if (rawRows.length < 2) {
    return { rows, errors: ['CSV file has no data rows'], totalRows: 0 };
  }

  const headers = rawRows[0];
  const cols = detectColumns(headers);
  const dataRows = rawRows.slice(1);

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (row.length < 2 || row.every(c => !c)) continue; // skip blank rows

    const lineNum = i + 2; // +2 because header is line 1

    // --- Date ---
    const rawDate = cols.dateIdx >= 0 ? row[cols.dateIdx] : '';
    const date = parseDate(rawDate);
    if (!date) {
      errors.push(`Row ${lineNum}: could not parse date "${rawDate}"`);
      continue;
    }

    // --- Description ---
    const description = cols.descIdx >= 0 ? row[cols.descIdx] : row[1] || 'Imported transaction';

    // --- Amount & Type ---
    let amount: number | null = null;
    let type: 'income' | 'expense' = 'expense';

    if (cols.creditIdx >= 0 && cols.debitIdx >= 0) {
      // Bank format: separate debit/credit columns
      const credit = parseAmount(row[cols.creditIdx] || '0');
      const debit = parseAmount(row[cols.debitIdx] || '0');
      if (credit && credit > 0) { amount = credit; type = 'income'; }
      else if (debit && debit > 0) { amount = debit; type = 'expense'; }
    } else if (cols.amountIdx >= 0) {
      amount = parseAmount(row[cols.amountIdx]);
      if (cols.typeIdx >= 0) {
        type = detectType(row[cols.typeIdx]);
      } else {
        // Negative = expense, positive = income
        const rawAmt = row[cols.amountIdx].trim();
        type = rawAmt.startsWith('-') ? 'expense' : 'income';
      }
    }

    if (!amount || amount <= 0) {
      errors.push(`Row ${lineNum}: could not parse amount`);
      continue;
    }

    rows.push({ date, description: description.trim(), amount, type, rawRow: row });
  }

  return { rows, errors, totalRows: dataRows.length };
}

// ============================================
// SMART CATEGORY DETECTION
// ============================================

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Food: [
    'shoprite', 'spar', 'kfc', 'chicken republic', 'mr biggs', 'dominos', 'pizza',
    'coldstone', 'tastee fried', 'tantalizers', 'food', 'restaurant', 'lunch',
    'dinner', 'breakfast', 'cafe', 'eatery', 'bukka', 'buka', 'suya', 'shawarma',
    'grocery', 'groceries', 'market', 'palate', 'yellowchili', 'nandos'
  ],
  Transport: [
    'uber', 'bolt', 'taxify', 'ride', 'fuel', 'petrol', 'filling station', 'total',
    'mobil', 'oando', 'nnpc', 'transport', 'bus', 'danfo', 'okada', 'keke',
    'vehicle', 'car park', 'toll', 'lagos bus', 'bmobile'
  ],
  Bills: [
    'dstv', 'startimes', 'gotv', 'electricity', 'ekedc', 'ikedc', 'phcn', 'nepa',
    'water', 'subscription', 'internet', 'isp', 'spectranet',
    'smile', 'swift', 'airtel', 'mtn', 'glo', '9mobile', 'broadband',
    'utility', 'waste', 'lawma', 'cable', 'bank charge', 'maintenance fee',
    'service charge', 'commission', 'vat', 'airtime', 'recharge', 'data'
  ],
  Shopping: [
    'jumia', 'konga', 'amazon', 'aliexpress', 'ebay', 'jiji', 'payporte',
    'slot', 'pointek', 'computer', 'phone', 'iphone', 'samsung', 'cloth',
    'fashion', 'zara', 'h&m', 'primark', 'boutique', 'shoes', 'bag',
    'accessories', 'cosmetics', 'sephora', 'perfume', 'watch', 'purchase'
  ],
  Health: [
    'hospital', 'clinic', 'pharmacy', 'pharmacare', 'medplus', 'drug', 'medicine',
    'doctor', 'lab', 'laboratory', 'health', 'medical', 'checkup', 'dental',
    'optician', 'surgery', 'physiotherapy', 'consultation', 'nhia', 'hmo', 'gym'
  ],
  Entertainment: [
    'netflix', 'spotify', 'apple music', 'cinema', 'silverbird', 'filmhouse',
    'genesis', 'event', 'concert', 'ticket', 'game', 'playstation', 'xbox',
    'steam', 'showmax', 'disney', 'amazon prime', 'youtube premium', 'park',
    'museum', 'fun', 'club', 'lounge', 'bar', 'nightlife'
  ],
  Education: [
    'school', 'tuition', 'university', 'college', 'course', 'training', 'udemy',
    'coursera', 'book', 'textbook', 'stationery', 'pen', 'notebook', 'tutorial',
    'lesson', 'exam', 'waec', 'jamb', 'neco', 'nabteb', 'certification'
  ],
  Housing: [
    'rent', 'landlord', 'property', 'building', 'plumber', 'electrician',
    'carpenter', 'artisan', 'repair', 'renovation', 'paint', 'furniture',
    'household', 'cleaning', 'laundry', 'dry clean'
  ],
  Savings: [
    'savings', 'investment', 'save', 'fixed deposit', 'mutual fund', 'stash',
    'piggybank', 'piggyvest', 'cowrywise', 'bamboo', 'risevest', 'transfer to savings'
  ],
};

/**
 * Detect the category of a transaction from its description
 */
function detectCategory(description: string, type: 'income' | 'expense'): string {
  if (type === 'income') return 'Salary';

  const lower = description.toLowerCase();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return category;
    }
  }
  return 'Other';
}

/**
 * Convert parsed CSV rows to CreateTransactionData
 */
export function csvRowsToTransactions(rows: CSVRow[]): CreateTransactionData[] {
  return rows.map(row => ({
    type: row.type,
    amount: row.amount,
    category: detectCategory(row.description, row.type),
    description: row.description,
    date: row.date,
  }));
}
