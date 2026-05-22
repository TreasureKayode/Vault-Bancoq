/**
 * Toast Notification Context
 * 
 * This context provides a global toast notification system.
 * It allows any component to show success, error, warning, or info messages.
 * 
 * Features:
 * - Multiple toast types (success, error, warning, info)
 * - Auto-dismiss with configurable duration
 * - Manual dismiss option
 * - Stacked toast display
 * - Smooth animations
 * 
 * Usage:
 * - Wrap your app with <ToastProvider>
 * - Use useToast() hook to show notifications
 * 
 * Example:
 * const { showSuccess, showError } = useToast();
 * showSuccess('Transaction added successfully!');
 * showError('Failed to save transaction');
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import type { Toast, ToastType } from '../types';

// ============================================
// CONTEXT TYPE DEFINITION
// ============================================

interface ToastContextType {
  // Individual type methods
  showSuccess: (message: string, duration?: number) => void;
  showError: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  
  // Generic method
  showToast: (message: string, type: ToastType, duration?: number) => void;
  
  // Remove a specific toast
  removeToast: (id: string) => void;
  
  // Clear all toasts
  clearAll: () => void;
}

// ============================================
// CONTEXT CREATION
// ============================================

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// ============================================
// HOOK
// ============================================

/**
 * Custom hook to access toast context
 * @throws Error if used outside of ToastProvider
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// ============================================
// CONSTANTS
// ============================================

const DEFAULT_DURATION = 5000; // 5 seconds
const MAX_TOASTS = 5; // Maximum number of toasts to show at once

// ============================================
// TOAST COMPONENT
// ============================================

interface ToastItemProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

function ToastItem({ toast, onRemove }: ToastItemProps) {
  // Get icon based on type
  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'info':
        return <Info className="w-5 h-5 text-blue-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  // Get background color based on type
  const getBackgroundClass = () => {
    switch (toast.type) {
      case 'success':
        return 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800';
      case 'error':
        return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
      case 'warning':
        return 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800';
      case 'info':
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800';
      default:
        return 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700';
    }
  };

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border
        transform transition-all duration-300 ease-out
        animate-in slide-in-from-right-full fade-in
        ${getBackgroundClass()}
      `}
      role="alert"
    >
      {getIcon()}
      <p className="flex-1 text-sm font-medium text-gray-800 dark:text-gray-100">
        {toast.message}
      </p>
      <button
        onClick={() => onRemove(toast.id)}
        className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
      </button>
    </div>
  );
}

// ============================================
// PROVIDER COMPONENT
// ============================================

interface ToastProviderProps {
  children: React.ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  // ============================================
  // TOAST ACTIONS
  // ============================================

  /**
   * Remove a toast by ID
   */
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * Add a new toast
   */
  const addToast = useCallback((message: string, type: ToastType, duration?: number) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const toastDuration = duration || DEFAULT_DURATION;

    setToasts((prev) => {
      // Remove oldest toast if we're at the limit
      const newToasts = prev.length >= MAX_TOASTS ? prev.slice(1) : prev;
      return [...newToasts, { id, message, type, duration: toastDuration }];
    });

    // Auto-remove after duration
    setTimeout(() => {
      removeToast(id);
    }, toastDuration);
  }, [removeToast]);

  /**
   * Show a success toast
   */
  const showSuccess = useCallback((message: string, duration?: number) => {
    addToast(message, 'success', duration);
  }, [addToast]);

  /**
   * Show an error toast
   */
  const showError = useCallback((message: string, duration?: number) => {
    addToast(message, 'error', duration);
  }, [addToast]);

  /**
   * Show a warning toast
   */
  const showWarning = useCallback((message: string, duration?: number) => {
    addToast(message, 'warning', duration);
  }, [addToast]);

  /**
   * Show an info toast
   */
  const showInfo = useCallback((message: string, duration?: number) => {
    addToast(message, 'info', duration);
  }, [addToast]);

  /**
   * Show a toast with specific type (generic method)
   */
  const showToast = useCallback((message: string, type: ToastType, duration?: number) => {
    addToast(message, type, duration);
  }, [addToast]);

  /**
   * Clear all toasts
   */
  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value: ToastContextType = {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showToast,
    removeToast,
    clearAll,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      
      {/* Toast Container */}
      <div
        className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onRemove={removeToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastContext;
