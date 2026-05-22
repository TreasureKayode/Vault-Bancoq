/**
 * CSV Import Modal Component
 * 
 * Allows users to upload a bank statement CSV file,
 * preview the parsed transactions, and confirm bulk import.
 */

import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, AlertTriangle, CheckCircle2, Loader2, X, Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { parseCSV, csvRowsToTransactions } from '../../services/csvImport';
import type { CSVRow } from '../../services/csvImport';
import type { CreateTransactionData } from '../../types';

// ============================================
// PROPS
// ============================================

interface CSVImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (transactions: CreateTransactionData[]) => Promise<void>;
}

// ============================================
// COMPONENT
// ============================================

export function CSVImportModal({ open, onOpenChange, onImport }: CSVImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedRows, setParsedRows] = useState<CSVRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState('');
  const [step, setStep] = useState<'upload' | 'preview' | 'importing' | 'done'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  // Reset state when closing
  const handleClose = () => {
    setParsedRows([]);
    setParseErrors([]);
    setFileName('');
    setStep('upload');
    setImportedCount(0);
    onOpenChange(false);
  };

  // Process the selected/dropped file
  const processFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setParseErrors(['Please upload a .csv file']);
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const result = parseCSV(text);
      setParsedRows(result.rows);
      setParseErrors(result.errors);
      setStep('preview');
    };
    reader.readAsText(file);
  }, []);

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // Confirm import
  const handleConfirmImport = async () => {
    if (parsedRows.length === 0) return;
    setStep('importing');
    const transactions = csvRowsToTransactions(parsedRows);
    await onImport(transactions);
    setImportedCount(transactions.length);
    setStep('done');
  };

  const incomeCount = parsedRows.filter(r => r.type === 'income').length;
  const expenseCount = parsedRows.filter(r => r.type === 'expense').length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            Import Bank Statement CSV
          </DialogTitle>
          <DialogDescription>
            Download your statement from your bank's website and upload it here.
          </DialogDescription>
        </DialogHeader>

        {/* STEP 1: Upload */}
        {step === 'upload' && (
          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                  : 'border-gray-300 dark:border-gray-600 hover:border-emerald-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
              }`}
            >
              <Upload className="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
              <p className="font-medium text-gray-700 dark:text-gray-300">
                Drop your CSV file here
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                or <span className="text-emerald-600 underline">click to browse</span>
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Error display */}
            {parseErrors.length > 0 && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-400">
                {parseErrors[0]}
              </div>
            )}

            {/* Info banner */}
            <div className="flex gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-sm text-blue-700 dark:text-blue-400">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>Supported banks: GTBank, Access Bank, Zenith, UBA, First Bank, Kuda. Download your statement as CSV from internet banking.</span>
            </div>
          </div>
        )}

        {/* STEP 2: Preview */}
        {step === 'preview' && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">{fileName}</span>
              <Badge variant="secondary">{parsedRows.length} transactions found</Badge>
              {incomeCount > 0 && <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">{incomeCount} income</Badge>}
              {expenseCount > 0 && <Badge className="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">{expenseCount} expense</Badge>}
            </div>

            {/* Parse errors */}
            {parseErrors.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  {parseErrors.length} rows skipped due to errors
                </div>
                <ul className="text-xs text-amber-600 dark:text-amber-500 space-y-0.5 max-h-16 overflow-y-auto">
                  {parseErrors.slice(0, 5).map((err, i) => <li key={i}>• {err}</li>)}
                  {parseErrors.length > 5 && <li>...and {parseErrors.length - 5} more</li>}
                </ul>
              </div>
            )}

            {/* Preview table */}
            {parsedRows.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-60">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Date</th>
                        <th className="text-left px-3 py-2 text-xs text-gray-500 font-medium">Description</th>
                        <th className="text-right px-3 py-2 text-xs text-gray-500 font-medium">Amount</th>
                        <th className="text-center px-3 py-2 text-xs text-gray-500 font-medium">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {parsedRows.slice(0, 20).map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-300 whitespace-nowrap">{row.date}</td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-300 max-w-[200px] truncate">{row.description}</td>
                          <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-white whitespace-nowrap">
                            {row.amount.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              row.type === 'income'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                            }`}>{row.type}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedRows.length > 20 && (
                  <div className="text-center py-2 text-xs text-gray-500 bg-gray-50 dark:bg-gray-800 border-t">
                    Showing 20 of {parsedRows.length} transactions
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                No valid transactions could be parsed from this file.
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => { setParsedRows([]); setParseErrors([]); setFileName(''); setStep('upload'); }} className="flex-1">
                <X className="w-4 h-4 mr-1" /> Try Different File
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={parsedRows.length === 0}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              >
                Import {parsedRows.length} Transactions
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Importing */}
        {step === 'importing' && (
          <div className="flex flex-col items-center justify-center py-10 gap-4">
            <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
            <p className="font-medium text-gray-700 dark:text-gray-300">Importing transactions...</p>
            <p className="text-sm text-gray-500">Please wait</p>
          </div>
        )}

        {/* STEP 4: Done */}
        {step === 'done' && (
          <div className="flex flex-col items-center justify-center py-10 gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">Import Complete!</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Successfully imported <span className="font-semibold text-emerald-600">{importedCount} transactions</span>
            </p>
            <Button onClick={handleClose} className="bg-emerald-600 hover:bg-emerald-700 mt-2">
              View Transactions
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default CSVImportModal;
