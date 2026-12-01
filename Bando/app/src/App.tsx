/**
 * Personal Finance Management System - Main App Component
 * 
 * This is the root component of the application. It sets up:
 * - React Router for navigation
 * - Context providers (Auth, Theme, Toast)
 * - Protected routes
 * - Global layout
 * 
 * Architecture:
 * - Public routes: Login, Register, Forgot Password
 * - Protected routes: Dashboard, Transactions, Reports, Settings
 * - All protected routes use the DashboardLayout
 */

import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate 
} from 'react-router-dom';
import { SplashScreen } from './components/SplashScreen';

// Context Providers
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';


// Layouts
import { DashboardLayout } from './components/layout/DashboardLayout';

// Auth Components
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Pages
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { BudgetsPage } from './pages/BudgetsPage';


// ============================================
// MAIN APP COMPONENT
// ============================================

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <AppRoutes />
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

// ============================================
// ROUTES CONFIGURATION
// ============================================

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      
      {/* Redirect root to dashboard or login */}
      <Route path="/" element={<RootRedirect />} />
      
      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
      </Route>
      
      <Route
        path="/transactions"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TransactionsPage />} />
      </Route>
      
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ReportsPage />} />
      </Route>
      
      <Route
        path="/budgets"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<BudgetsPage />} />
      </Route>


      
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SettingsPage />} />
      </Route>
      
      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// ============================================
// ROOT REDIRECT COMPONENT
// ============================================

/**
 * Waits for auth to resolve, then redirects to dashboard (authenticated)
 * or login (unauthenticated). Prevents blank screen on page refresh.
 */
function RootRedirect() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
}

export default App;
