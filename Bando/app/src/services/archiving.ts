/**
 * Archiving Service
 *
 * Generates monthly PDF reports and stores them in Supabase Storage.
 * Tracks archives in the `report_archives` table for a user's history.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from './supabase';
import type { Transaction, ReportArchive } from '../types';

// ============================================
// PDF GENERATION
// ============================================

/**
 * Generates a PDF report for a given month's transactions.
 * @param month - YYYY-MM format
 * @param transactions - Transactions for that month
 * @param userName - Display name for report header
 * @param currency - Currency code (e.g. GBP)
 */
export function generateMonthlyPDF(
  month: string,
  transactions: Transaction[],
  userName: string,
  currency: string
): Blob {
  const doc = new jsPDF();
  const [year, mon] = month.split('-');
  const monthName = new Date(parseInt(year), parseInt(mon) - 1).toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });

  const fmt = (n: number) =>
    new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(n);

  // --- Header ---
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Vault Banco', 14, 13);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Monthly Financial Report — ${monthName}`, 14, 22);

  // --- User + Generated date ---
  doc.setTextColor(80, 80, 80);
  doc.setFontSize(9);
  doc.text(`Account: ${userName}`, 14, 38);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { dateStyle: 'long' })}`, 14, 44);

  // --- Summary ---
  const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text('Summary', 14, 56);

  autoTable(doc, {
    startY: 60,
    head: [['Income', 'Expenses', 'Net Balance']],
    body: [[fmt(income), fmt(expense), fmt(balance)]],
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129] },
    styles: { halign: 'center' },
  });

  // --- Category Breakdown ---
  const byCategory: Record<string, number> = {};
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    });

  const catRows = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => [cat, fmt(amt), expense > 0 ? `${((amt / expense) * 100).toFixed(1)}%` : '—']);

  const afterSummary = (doc as any).lastAutoTable?.finalY ?? 80;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Expense Breakdown by Category', 14, afterSummary + 10);

  autoTable(doc, {
    startY: afterSummary + 14,
    head: [['Category', 'Amount', '% of Total']],
    body: catRows.length > 0 ? catRows : [['No expenses', '—', '—']],
    theme: 'striped',
    headStyles: { fillColor: [99, 102, 241] },
  });

  // --- Transaction List ---
  const afterCat = (doc as any).lastAutoTable?.finalY ?? 120;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Transaction Detail', 14, afterCat + 10);

  const txRows = transactions.map((t) => [
    new Date(t.date).toLocaleDateString('en-GB'),
    t.type.charAt(0).toUpperCase() + t.type.slice(1),
    t.category,
    t.description.length > 35 ? t.description.slice(0, 35) + '…' : t.description,
    fmt(t.amount),
  ]);

  autoTable(doc, {
    startY: afterCat + 14,
    head: [['Date', 'Type', 'Category', 'Description', 'Amount']],
    body: txRows.length > 0 ? txRows : [['—', '—', '—', 'No transactions', '—']],
    theme: 'striped',
    headStyles: { fillColor: [55, 65, 81] },
    styles: { fontSize: 8 },
    columnStyles: { 4: { halign: 'right' } },
  });

  // --- Footer ---
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Page ${i} of ${pageCount}  •  Vault Banco — Confidential`, 14, 290);
  }

  return doc.output('blob');
}

// ============================================
// SUPABASE STORAGE UPLOAD
// ============================================

/**
 * Uploads a PDF blob to Supabase Storage under `reports/{userId}/{month}.pdf`
 * and records metadata in the `report_archives` table.
 */
export async function saveReportArchive(
  userId: string,
  month: string,
  pdfBlob: Blob
): Promise<ReportArchive> {
  const filePath = `${userId}/${month}.pdf`;

  // Upload to storage (upsert so re-running same month overwrites)
  const { error: uploadError } = await supabase.storage
    .from('reports')
    .upload(filePath, pdfBlob, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

  // Upsert metadata record
  const { data, error: dbError } = await supabase
    .from('report_archives')
    .upsert(
      { user_id: userId, month, file_path: filePath },
      { onConflict: 'user_id,month' }
    )
    .select()
    .single();

  if (dbError) throw new Error(`Archive record failed: ${dbError.message}`);
  return data as ReportArchive;
}

/**
 * Fetches the list of archived reports for a user, newest first.
 */
export async function fetchReportArchives(userId: string): Promise<ReportArchive[]> {
  const { data, error } = await supabase
    .from('report_archives')
    .select('*')
    .eq('user_id', userId)
    .order('month', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ReportArchive[]) || [];
}

/**
 * Gets a signed download URL for a stored PDF (valid for 60 seconds).
 */
export async function getReportDownloadUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('reports')
    .createSignedUrl(filePath, 60);

  if (error || !data) throw new Error('Could not create download URL');
  return data.signedUrl;
}

/**
 * Checks if the previous month's report has been archived; if not, auto-generates it.
 * Called silently on login.
 */
export async function checkAndAutoArchive(
  userId: string,
  transactions: Transaction[],
  userName: string,
  currency: string
): Promise<string | null> {
  const now = new Date();
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const monthKey = prevMonth.toISOString().slice(0, 7); // YYYY-MM

  // Check if already archived
  const { data: existing } = await supabase
    .from('report_archives')
    .select('id')
    .eq('user_id', userId)
    .eq('month', monthKey)
    .maybeSingle();

  if (existing) return null; // already done

  // Filter transactions for that month
  const monthTx = transactions.filter((t) => t.date.startsWith(monthKey));
  if (monthTx.length === 0) return null; // nothing to archive

  // Generate and save
  const blob = generateMonthlyPDF(monthKey, monthTx, userName, currency);
  await saveReportArchive(userId, monthKey, blob);
  return monthKey;
}
