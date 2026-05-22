/**
 * Theme Context
 * 
 * This context manages the application's dark/light mode theme.
 * It persists the user's preference in localStorage and applies
 * the theme class to the document root.
 * 
 * Features:
 * - Toggle between light and dark mode
 * - Persist preference in localStorage
 * - Sync with system preference (optional)
 * - Smooth transitions between themes
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ThemeMode } from '../types';

// ============================================
// CONSTANTS
// ============================================

const THEME_STORAGE_KEY = 'pfms-theme-preference';

// ============================================
// CONTEXT TYPE DEFINITION
// ============================================

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
}

// ============================================
// CONTEXT CREATION
// ============================================

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// ============================================
// HOOK
// ============================================

/**
 * Custom hook to access theme context
 * @throws Error if used outside of ThemeProvider
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get initial theme from localStorage or default to 'light'
 */
function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light';
  }

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    if (stored && (stored === 'light' || stored === 'dark')) {
      return stored;
    }

    // Check system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch (error) {
    console.error('Error reading theme from localStorage:', error);
  }

  return 'light';
}

// ============================================
// PROVIDER COMPONENT
// ============================================

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  // State
  const [theme, setThemeState] = useState<ThemeMode>('light');
  const [isReady, setIsReady] = useState(false);

  // Computed
  const isDark = theme === 'dark';

  // ============================================
  // INITIALIZATION EFFECT
  // ============================================

  useEffect(() => {
    // Get initial theme after mount (to avoid hydration mismatch)
    const initialTheme = getInitialTheme();
    setThemeState(initialTheme);
    setIsReady(true);
  }, []);

  // ============================================
  // THEME APPLICATION EFFECT
  // ============================================

  useEffect(() => {
    if (!isReady) return;

    const root = document.documentElement;
    
    // Apply or remove dark class
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Store preference
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.error('Error saving theme to localStorage:', error);
    }

    // Update meta theme-color for mobile browsers
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        'content',
        theme === 'dark' ? '#111827' : '#ffffff'
      );
    }
  }, [theme, isReady]);

  // ============================================
  // THEME ACTIONS
  // ============================================

  /**
   * Toggle between light and dark mode
   */
  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  /**
   * Set a specific theme
   */
  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
  }, []);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const value: ThemeContextType = {
    theme,
    isDark,
    toggleTheme,
    setTheme,
  };

  // Don't render until we've determined the initial theme
  // This prevents flash of wrong theme
  if (!isReady) {
    return null;
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export default ThemeContext;
