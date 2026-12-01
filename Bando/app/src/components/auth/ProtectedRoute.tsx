/**
 * Protected Route Component
 * 
 * This component guards routes that require authentication.
 * If the user is not authenticated, they are redirected to the login page.
 * It also handles loading states during authentication check.
 * 
 * Features:
 * - Authentication check
 * - Loading spinner while checking auth state
 * - Automatic redirect to login
 * - Preserve intended destination for post-login redirect
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { SplashScreen } from '../SplashScreen';

// ============================================
// PROPS INTERFACE
// ============================================

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// ============================================
// COMPONENT
// ============================================

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Show splash screen while checking authentication
  if (loading) {
    return <SplashScreen />;
  }

  // If not authenticated, redirect to login with return URL
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  // If authenticated, render the protected content
  return <>{children}</>;
}

export default ProtectedRoute;
