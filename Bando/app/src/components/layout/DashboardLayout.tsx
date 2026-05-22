/**
 * Dashboard Layout Component
 * 
 * This component provides the main layout structure for authenticated pages.
 * It includes the sidebar, header, and main content area with proper spacing.
 * 
 * Features:
 * - Responsive sidebar (collapsible on mobile)
 * - Sticky header
 * - Main content area with proper padding
 * - Smooth page transition animations
 */

import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '../../lib/utils';

// ============================================
// ANIMATED PAGE WRAPPER
// ============================================

function AnimatedPage({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Small delay so the fade starts after the DOM paints
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(10px)',
        transition: 'opacity 0.25s ease, transform 0.25s ease',
      }}
    >
      {children}
    </div>
  );
}

// ============================================
// COMPONENT
// ============================================

export function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Sidebar */}
      <Sidebar isOpen={isSidebarOpen} onToggle={toggleSidebar} />

      {/* Main Content Area */}
      <div className="lg:ml-64 min-h-screen flex flex-col">
        {/* Header */}
        <Header onMenuToggle={toggleSidebar} />

        {/* Main Content */}
        <main className={cn('flex-1 p-4 lg:p-6')}>
          <div className="max-w-7xl mx-auto">
            {/* Key on pathname triggers remount → animation plays on every navigation */}
            <AnimatedPage key={location.pathname}>
              <Outlet />
            </AnimatedPage>
          </div>
        </main>

        {/* Footer */}
        <footer className="py-4 px-4 lg:px-6 border-t border-gray-200 dark:border-gray-800">
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            © {new Date().getFullYear()} Vault Banco. Built for academic purposes.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default DashboardLayout;



