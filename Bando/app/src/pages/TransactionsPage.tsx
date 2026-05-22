/**
 * Transactions Page
 * 
 * This page displays all transactions with filtering, sorting, and CRUD operations.
 * It includes a search bar, filters, and a list of transactions.
 * 
 * Features:
 * - Search by description/category
 * - Filter by type (income/expense/all)
 * - Filter by date range
 * - Sort by date/amount/category
 * - Add new transaction
 * - Edit existing transaction
 * - Delete transaction
 * - Pagination (optional)
 */

import { useState } from 'react';
import { Plus, Search, Filter, X, Upload, Trash2 } from 'lucide-react';
import { useTransactions } from '../hooks/useTransactions';
import { TransactionItem } from '../components/cards/TransactionItem';
import { TransactionForm } from '../components/forms/TransactionForm';
import { CSVImportModal } from '../components/forms/CSVImportModal';
import { useToast } from '../contexts/ToastContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import type { Transaction, CreateTransactionData, TransactionType } from '../types';

// ============================================
// COMPONENT
// ============================================

export function TransactionsPage() {
  const {
    filteredTransactions,
    loading,
    filters,
    setFilters,
    clearFilters,
    sortOptions,
    setSortOptions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  } = useTransactions();
  const { showSuccess, showError } = useToast();

  // Local state
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  // Toggle single selection
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // Select / Deselect all visible transactions
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTransactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTransactions.map(t => t.id)));
    }
  };

  // Bulk delete selected transactions
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setIsBulkDeleting(true);
    for (const id of Array.from(selectedIds)) {
      await deleteTransaction(id, true); // silent = true, suppress individual toasts
    }
    setSelectedIds(new Set());
    setIsBulkDeleting(false);
    showSuccess(`${count} transaction${count > 1 ? 's' : ''} deleted successfully!`);
  };

  // Handle bulk CSV import
  const handleCSVImport = async (transactions: CreateTransactionData[]) => {
    let successCount = 0;
    for (const txn of transactions) {
      const { success } = await createTransaction(txn);
      if (success) successCount++;
    }
    if (successCount > 0) {
      showSuccess(`Successfully imported ${successCount} transactions!`);
    } else {
      showError('Import failed. Please check your file and try again.');
    }
  };

  // Handle add transaction
  const handleAdd = async (data: CreateTransactionData) => {
    setFormLoading(true);
    const { success } = await createTransaction(data);
    setFormLoading(false);
    if (success) {
      setIsAddDialogOpen(false);
    }
  };

  // Handle edit transaction
  const handleEdit = async (data: CreateTransactionData) => {
    if (!editingTransaction) return;
    
    setFormLoading(true);
    const { success } = await updateTransaction(editingTransaction.id, data);
    setFormLoading(false);
    if (success) {
      setEditingTransaction(null);
    }
  };

  // Handle delete transaction
  const handleDelete = async () => {
    if (!deletingTransaction) return;
    
    const { success } = await deleteTransaction(deletingTransaction.id);
    if (success) {
      setDeletingTransaction(null);
    }
  };

  // Check if any filters are active
  const hasActiveFilters = 
    filters.type !== 'all' || 
    filters.startDate || 
    filters.endDate || 
    filters.searchQuery;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Transactions
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            Manage your income and expenses
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsImportOpen(true)}
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
          >
            <Upload className="w-4 h-4 mr-2" />
            Import CSV
          </Button>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters Section */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Filters & Search
            </CardTitle>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-red-600 hover:text-red-700"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="w-4 h-4 mr-1" />
                {showFilters ? 'Hide' : 'Show'}
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Search by description or category..."
              value={filters.searchQuery || ''}
              onChange={(e) => setFilters({ searchQuery: e.target.value })}
              className="pl-10"
            />
          </div>

          {/* Extended Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {/* Type Filter */}
              <div className="space-y-2">
                <Label className="text-xs">Type</Label>
                <Select
                  value={filters.type || 'all'}
                  onValueChange={(value) => 
                    setFilters({ type: value as TransactionType | 'all' })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Start Date */}
              <div className="space-y-2">
                <Label className="text-xs">From Date</Label>
                <Input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => setFilters({ startDate: e.target.value })}
                />
              </div>

              {/* End Date */}
              <div className="space-y-2">
                <Label className="text-xs">To Date</Label>
                <Input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => setFilters({ endDate: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* Sort Options */}
          <div className="flex items-center gap-2 pt-2">
            <Label className="text-xs whitespace-nowrap">Sort by:</Label>
            <Select
              value={sortOptions.field}
              onValueChange={(value) => 
                setSortOptions({ ...sortOptions, field: value as any })
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="category">Category</SelectItem>
              </SelectContent>
            </Select>
            
            <Select
              value={sortOptions.order}
              onValueChange={(value) => 
                setSortOptions({ ...sortOptions, order: value as any })
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Descending</SelectItem>
                <SelectItem value="asc">Ascending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Delete Toolbar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={selectedIds.size === filteredTransactions.length}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-emerald-600 cursor-pointer"
            />
            <span className="text-sm font-medium text-red-700 dark:text-red-400">
              {selectedIds.size} transaction{selectedIds.size > 1 ? 's' : ''} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-gray-600">
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isBulkDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleBulkDelete}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              {isBulkDeleting ? 'Deleting...' : `Delete ${selectedIds.size}`}
            </Button>
          </div>
        </div>
      )}

      {/* Transactions List */}
      <div className="space-y-3">
        {/* Select All row (shown when there are transactions) */}
        {!loading && filteredTransactions.length > 0 && (
          <div className="flex items-center gap-2 px-1">
            <input
              type="checkbox"
              checked={selectedIds.size === filteredTransactions.length && filteredTransactions.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-emerald-600 cursor-pointer"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Select all ({filteredTransactions.length})
            </span>
          </div>
        )}
        {loading ? (
          // Loading skeleton
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse"
            />
          ))
        ) : filteredTransactions.length > 0 ? (
          filteredTransactions.map((transaction) => (
            <TransactionItem
              key={transaction.id}
              transaction={transaction}
              onEdit={setEditingTransaction}
              onDelete={setDeletingTransaction}
              selectable={true}
              selected={selectedIds.has(transaction.id)}
              onSelect={toggleSelect}
            />
          ))
        ) : (
          <div className="text-center py-12">
            <p className="text-lg font-medium text-gray-900 dark:text-white">
              No transactions found
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {hasActiveFilters
                ? 'Try adjusting your filters'
                : 'Add your first transaction to get started'}
            </p>
          </div>
        )}
      </div>

      {/* Add Transaction Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Transaction</DialogTitle>
          </DialogHeader>
          <TransactionForm
            onSubmit={handleAdd}
            onCancel={() => setIsAddDialogOpen(false)}
            loading={formLoading}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Transaction Dialog */}
      <Dialog 
        open={!!editingTransaction} 
        onOpenChange={() => setEditingTransaction(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          <TransactionForm
            transaction={editingTransaction}
            onSubmit={handleEdit}
            onCancel={() => setEditingTransaction(null)}
            loading={formLoading}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deletingTransaction}
        onOpenChange={() => setDeletingTransaction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this transaction? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* CSV Import Modal */}
      <CSVImportModal
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImport={handleCSVImport}
      />
    </div>
  );
}

export default TransactionsPage;
