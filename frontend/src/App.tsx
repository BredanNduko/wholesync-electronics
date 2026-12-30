import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';

// Pages
import { BuyerLayout } from './components/buyer/BuyerLayout';
import { BuyerStorefront } from './pages/buyer/BuyerStorefront';
import { BuyerOrders } from './pages/buyer/BuyerOrders';
import { BuyerCheckout } from './pages/buyer/BuyerCheckout';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminOrders } from './pages/admin/AdminOrders';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { LandingPage } from './pages/LandingPage';
import { DemoBar } from './demo/DemoBar';

// The demo can be hosted in any folder, so it keeps its pages after a # in the address.
const Router = __DEMO__ ? HashRouter : BrowserRouter;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/store" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Buyer routes */}
          <Route
            path="/store"
            element={
              <ProtectedRoute>
                <BuyerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<BuyerStorefront />} />
            <Route path="orders" element={<BuyerOrders />} />
            <Route path="checkout" element={<BuyerCheckout />} />
          </Route>

          {/* Admin routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      {__DEMO__ && <DemoBar />}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1A2035',
            color: '#F0F4FF',
            border: '1px solid rgba(0, 212, 255, 0.2)',
            fontFamily: 'Inter, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00D4FF', secondary: '#0A0F1E' } },
          error: { iconTheme: { primary: '#F87171', secondary: '#0A0F1E' } },
        }}
      />
    </QueryClientProvider>
  );
}
