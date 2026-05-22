/**
 * Reports Page
 * 
 * This page provides detailed financial reports and visualizations.
 * It includes expense breakdown, income vs expenses over time, and category analysis.
 * 
 * Features:
 * - Expense breakdown by category (pie chart)
 * - Income vs Expenses trend (bar chart)
 * - Category-wise statistics
 * - Date range filtering
 * - Export as PDF or Excel
 * - Monthly archive: auto-save + manual save to Supabase Storage
 */

import { useState, useMemo, useCallback, useEffect } from 'react';
import { Download, Calendar, FileText, FileSpreadsheet, Archive, Loader2, SaveAll } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { useTransactions } from '../hooks/useTransactions';
import { useCategories } from '../hooks/useCategories';
import { useAuth } from '../contexts/AuthContext';
import {
  generateMonthlyPDF,
  saveReportArchive,
  fetchReportArchives,
  getReportDownloadUrl,
  checkAndAutoArchive,
} from '../services/archiving';
import { ExpensePieChart } from '../components/charts/ExpensePieChart';
import { IncomeExpenseBarChart } from '../components/charts/IncomeExpenseBarChart';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { cn } from '../lib/utils';
import type { CategoryBreakdown, MonthlyData, ReportArchive } from '../types';

// Currency symbol map
const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$', NGN: '₦', EUR: '€', GBP: '£', JPY: '¥', CAD: 'C$',
};

type ReportTab = 'reports' | 'archive';

// ============================================
// COMPONENT
// ============================================

export function ReportsPage() {
  const { transactions } = useTransactions();
  const { getCategoryColor } = useCategories();
  const { profile, user } = useAuth();
  const userCurrency = profile?.currency || 'USD';
  const currencySymbol = CURRENCY_SYMBOLS[userCurrency] || '$';

  // Tab state
  const [activeTab, setActiveTab] = useState<ReportTab>('reports');

  // Date range state
  const [startDate, setStartDate] = useState(
    format(startOfMonth(subMonths(new Date(), 5)), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

  // Archive state
  const [archives, setArchives] = useState<ReportArchive[]>([]);
  const [archivesLoading, setArchivesLoading] = useState(false);
  const [savingArchive, setSavingArchive] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Load archives when tab opens
  useEffect(() => {
    if (activeTab !== 'archive' || !user) return;
    setArchivesLoading(true);
    fetchReportArchives(user.id)
      .then(setArchives)
      .catch(console.error)
      .finally(() => setArchivesLoading(false));
  }, [activeTab, user]);

  // Auto-archive previous month on first load
  useEffect(() => {
    if (!user || !profile || transactions.length === 0) return;
    checkAndAutoArchive(
      user.id,
      transactions,
      profile.full_name || user.email || 'User',
      userCurrency
    ).catch(console.error);
  // Only run once when transactions first load
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions.length > 0]);

  // Save current month's report to archive
  const handleSaveArchive = useCallback(async () => {
    if (!user || !profile) return;
    setSavingArchive(true);
    try {
      const now = new Date();
      const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const monthTx = transactions.filter((t) => t.date.startsWith(monthKey));
      const blob = generateMonthlyPDF(
        monthKey,
        monthTx,
        profile.full_name || user.email || 'User',
        userCurrency
      );
      const saved = await saveReportArchive(user.id, monthKey, blob);
      setArchives((prev) => {
        const exists = prev.some((a) => a.month === monthKey);
        return exists
          ? prev.map((a) => (a.month === monthKey ? saved : a))
          : [saved, ...prev];
      });
    } catch (err) {
      console.error('Archive save failed', err);
    } finally {
      setSavingArchive(false);
    }
  }, [user, profile, transactions, userCurrency]);

  // Download a stored archive
  const handleDownloadArchive = useCallback(async (archive: ReportArchive) => {
    setDownloadingId(archive.id);
    try {
      const url = await getReportDownloadUrl(archive.file_path);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vault-banco-report-${archive.month}.pdf`;
      a.click();
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setDownloadingId(null);
    }
  }, []);

  // Filter transactions by date range
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const tDate = new Date(t.date);
      return tDate >= new Date(startDate) && tDate <= new Date(endDate);
    });
  }, [transactions, startDate, endDate]);

  // Calculate expense breakdown
  const expenseBreakdown: CategoryBreakdown[] = useMemo(() => {
    const expenses = filteredTransactions.filter((t) => t.type === 'expense');
    const total = expenses.reduce((sum, t) => sum + t.amount, 0);
    
    const byCategory = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(byCategory)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        color: getCategoryColor(category),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions, getCategoryColor]);

  // Calculate monthly data
  const monthlyData: MonthlyData[] = useMemo(() => {
    const months: MonthlyData[] = [];
    let currentDate = new Date(startDate);
    const end = new Date(endDate);

    while (currentDate <= end) {
      const monthStr = format(currentDate, 'MMM yyyy');
      const monthIndex = currentDate.getMonth();
      const year = currentDate.getFullYear();

      const monthTransactions = filteredTransactions.filter((t) => {
        const tDate = new Date(t.date);
        return tDate.getMonth() === monthIndex && tDate.getFullYear() === year;
      });

      const income = monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

      const expenses = monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      months.push({ month: monthStr, income, expenses });

      // Move to next month
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return months;
  }, [filteredTransactions, startDate, endDate]);

  // Calculate summary statistics
  const summary = useMemo(() => {
    const income = filteredTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = filteredTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      income,
      expenses,
      balance: income - expenses,
      transactionCount: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: userCurrency,
    }).format(amount);
  };

  // ============================================
  // EXPORT FUNCTIONS
  // ============================================

  const exportToPDF = useCallback(async () => {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(16, 185, 129); // emerald
    doc.text('Financial Report', pageWidth / 2, 20, { align: 'center' });

    // Date range
    doc.setFontSize(10);
    doc.setTextColor(107, 114, 128);
    doc.text(
      `Period: ${format(new Date(startDate), 'MMM d, yyyy')} - ${format(new Date(endDate), 'MMM d, yyyy')}`,
      pageWidth / 2, 28, { align: 'center' }
    );
    doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy h:mm a')}`, pageWidth / 2, 34, { align: 'center' });

    // Summary section
    doc.setFontSize(14);
    doc.setTextColor(31, 41, 55);
    doc.text('Summary', 14, 48);

    autoTable(doc, {
      startY: 52,
      head: [['Metric', 'Amount']],
      body: [
        ['Total Income', `${currencySymbol}${summary.income.toLocaleString()}`],
        ['Total Expenses', `${currencySymbol}${summary.expenses.toLocaleString()}`],
        ['Net Balance', `${currencySymbol}${summary.balance.toLocaleString()}`],
        ['Total Transactions', summary.transactionCount.toString()],
      ],
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 14, right: 14 },
    });

    // Expense breakdown
    if (expenseBreakdown.length > 0) {
      const finalY = (doc as any).lastAutoTable.finalY || 100;
      doc.setFontSize(14);
      doc.setTextColor(31, 41, 55);
      doc.text('Expense Breakdown by Category', 14, finalY + 12);

      autoTable(doc, {
        startY: finalY + 16,
        head: [['Category', 'Amount', 'Percentage']],
        body: expenseBreakdown.map((item) => [
          item.category,
          `${currencySymbol}${item.amount.toLocaleString()}`,
          `${item.percentage.toFixed(1)}%`,
        ]),
        theme: 'grid',
        headStyles: { fillColor: [16, 185, 129], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
      });
    }

    // Transactions list
    if (filteredTransactions.length > 0) {
      const finalY2 = (doc as any).lastAutoTable.finalY || 160;
      
      // Check if we need a new page
      if (finalY2 > 230) doc.addPage();
      const yPos = finalY2 > 230 ? 20 : finalY2 + 12;

      doc.setFontSize(14);
      doc.setTextColor(31, 41, 55);
      doc.text('Transaction Details', 14, yPos);

      const sortedTransactions = [...filteredTransactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      autoTable(doc, {
        startY: yPos + 4,
        head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
        body: sortedTransactions.map((t) => [
          format(new Date(t.date), 'MMM d, yyyy'),
          t.description,
          t.category,
          t.type.charAt(0).toUpperCase() + t.type.slice(1),
          `${t.type === 'income' ? '+' : '-'}${currencySymbol}${t.amount.toLocaleString()}`,
        ]),
        theme: 'grid',
        headStyles: { fillColor: [16, 185, 129], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        margin: { left: 14, right: 14 },
        styles: { fontSize: 8 },
      });
    }

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text(
        `PFMS Financial Report - Page ${i} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }

    doc.save(`financial-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  }, [startDate, endDate, summary, expenseBreakdown, filteredTransactions, currencySymbol]);

  const exportToExcel = useCallback(async () => {
    const XLSX = await import('xlsx');

    const wb = XLSX.utils.book_new();

    // Summary sheet
    const summaryData = [
      ['PFMS Financial Report'],
      [`Period: ${format(new Date(startDate), 'MMM d, yyyy')} - ${format(new Date(endDate), 'MMM d, yyyy')}`],
      [`Generated: ${format(new Date(), 'MMM d, yyyy h:mm a')}`],
      [],
      ['Metric', 'Amount'],
      ['Total Income', summary.income],
      ['Total Expenses', summary.expenses],
      ['Net Balance', summary.balance],
      ['Total Transactions', summary.transactionCount],
      [],
      ['Expense Breakdown'],
      ['Category', 'Amount', 'Percentage'],
      ...expenseBreakdown.map((item) => [
        item.category,
        item.amount,
        `${item.percentage.toFixed(1)}%`,
      ]),
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    
    // Set column widths
    summarySheet['!cols'] = [{ wch: 20 }, { wch: 18 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    // Transactions sheet
    const sortedTransactions = [...filteredTransactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const transData = [
      ['Date', 'Description', 'Category', 'Type', 'Amount'],
      ...sortedTransactions.map((t) => [
        format(new Date(t.date), 'yyyy-MM-dd'),
        t.description,
        t.category,
        t.type.charAt(0).toUpperCase() + t.type.slice(1),
        t.type === 'income' ? t.amount : -t.amount,
      ]),
    ];
    const transSheet = XLSX.utils.aoa_to_sheet(transData);
    transSheet['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, transSheet, 'Transactions');

    // Monthly sheet
    const monthlySheetData = [
      ['Month', 'Income', 'Expenses', 'Net'],
      ...monthlyData.map((m) => [m.month, m.income, m.expenses, m.income - m.expenses]),
    ];
    const monthSheet = XLSX.utils.aoa_to_sheet(monthlySheetData);
    monthSheet['!cols'] = [{ wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, monthSheet, 'Monthly');

    XLSX.writeFile(wb, `financial-report-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  }, [startDate, endDate, summary, expenseBreakdown, filteredTransactions, monthlyData]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Reports</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Analyze your income and expenses, and archive monthly records.
          </p>
        </div>

        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Export Report
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={exportToPDF} className="gap-2 cursor-pointer">
              <FileText className="w-4 h-4 text-red-500" />
              Export as PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={exportToExcel} className="gap-2 cursor-pointer">
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
              Export as Excel
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800/60 rounded-xl p-1 w-fit">
        {(['reports', 'archive'] as ReportTab[]).map((t) => (
          <button
            id={`reports-tab-${t}`}
            key={t}
            onClick={() => setActiveTab(t)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all duration-200',
              activeTab === t
                ? 'bg-white dark:bg-gray-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            )}
          >
            {t === 'reports' ? <FileText className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
            {t === 'reports' ? 'Reports' : 'Monthly Archive'}
          </button>
        ))}
      </div>

      {/* ---- ARCHIVE TAB ---- */}
      {activeTab === 'archive' && (
        <div className="space-y-4">
          {/* Save current month */}
          <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-emerald-200 dark:border-emerald-800">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <p className="font-semibold text-gray-900 dark:text-white">Save This Month's Report</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  Generates a PDF for {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })} and stores it in your archive.
                </p>
              </div>
              <Button
                id="save-archive-btn"
                onClick={handleSaveArchive}
                disabled={savingArchive}
                className="bg-emerald-600 hover:bg-emerald-700 shrink-0"
              >
                {savingArchive ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <SaveAll className="w-4 h-4 mr-2" />
                )}
                {savingArchive ? 'Saving…' : 'Save to Archive'}
              </Button>
            </CardContent>
          </Card>

          {/* Archive list */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Archived Reports</CardTitle>
              <CardDescription>Previous months saved automatically or manually.</CardDescription>
            </CardHeader>
            <CardContent>
              {archivesLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                </div>
              ) : archives.length === 0 ? (
                <div className="text-center py-10 text-gray-400 dark:text-gray-600">
                  <Archive className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="font-medium">No archived reports yet</p>
                  <p className="text-sm">Previous months are auto-saved on your first login of a new month.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {archives.map((archive) => {
                    const [year, mon] = archive.month.split('-');
                    const label = new Date(parseInt(year), parseInt(mon) - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
                    return (
                      <div key={archive.id} className="flex items-center gap-3 py-3">
                        <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-red-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 dark:text-white">{label}</p>
                          <p className="text-xs text-gray-400">Saved {new Date(archive.created_at).toLocaleDateString('en-GB')}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingId === archive.id}
                          onClick={() => handleDownloadArchive(archive)}
                        >
                          {downloadingId === archive.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span className="ml-1.5">Download</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ---- REPORTS TAB ---- */}
      {activeTab === 'reports' && (<>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Date Range
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">From</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">To</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Income</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(summary.income)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
              {formatCurrency(summary.expenses)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Net Balance</p>
            <p className={`text-2xl font-bold mt-1 ${
              summary.balance >= 0 
                ? 'text-emerald-600 dark:text-emerald-400' 
                : 'text-red-600 dark:text-red-400'
            }`}>
              {formatCurrency(summary.balance)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">Transactions</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {summary.transactionCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              Expense Breakdown by Category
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
              Income vs Expenses Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <IncomeExpenseBarChart data={monthlyData} />
          </CardContent>
        </Card>
      </div>

      {/* Category Details Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white">
            Category Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          {expenseBreakdown.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Category
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Amount
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                      Percentage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {expenseBreakdown.map((item) => (
                    <tr
                      key={item.category}
                      className="border-b border-gray-100 dark:border-gray-800 last:border-0"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-gray-900 dark:text-white">
                            {item.category}
                          </span>
                        </div>
                      </td>
                      <td className="text-right py-3 px-4 text-gray-900 dark:text-white">
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="text-right py-3 px-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p>No expense data for the selected period</p>
            </div>
          )}
        </CardContent>
      </Card>

      </>)}
    </div>
  );
}

export default ReportsPage;

