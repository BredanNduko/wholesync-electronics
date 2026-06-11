import React, { useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Package, LogOut, Zap, User, Home, ClipboardList } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { CartDrawer } from './CartDrawer';
import { motion, AnimatePresence } from 'framer-motion';

export function BuyerLayout() {
  const { user, logout } = useAuthStore();
  const { itemCount, fetchCart, toggleCart, isOpen } = useCartStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user) fetchCart();
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const count = itemCount();

  const navItems = [
    { to: '/store', icon: Home, label: 'Store', exact: true },
    { to: '/store/orders', icon: ClipboardList, label: 'My Orders' },
  ];

  return (
    <div className="min-h-screen bg-accent-gray flex flex-col">
      {/* Header */}
      <header className="bg-white border-b-2 border-primary-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/store" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:scale-110 transition-transform duration-300">
              <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-lg text-gradient">WholesSync</span>
          </Link>

          {/* Nav links */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map(({ to, icon: Icon, label, exact }) => {
              const active = exact ? location.pathname === to : location.pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md shadow-primary-500/20' : 'text-dark-500 hover:text-dark-800 hover:bg-dark-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* User info */}
            <div className="hidden sm:flex items-center gap-2 text-sm text-dark-500 mr-2 font-medium">
              <User className="w-4 h-4 text-primary-500" />
              <span>{user?.name?.split(' ')[0]}</span>
              {user?.company && <span className="text-dark-300">• {user.company}</span>}
            </div>

            {/* Cart button */}
            <button
              onClick={toggleCart}
              className="relative flex items-center gap-2 bg-white hover:bg-dark-50 border-2 border-dark-200 hover:border-primary-300 text-dark-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <ShoppingCart className="w-4 h-4 text-accent-orange" />
              <span className="hidden sm:inline">Cart</span>
              {count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r from-primary-500 to-primary-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg shadow-primary-500/30"
                >
                  {count}
                </motion.span>
              )}
            </button>

            <button onClick={handleLogout} className="btn-ghost p-2" title="Sign out">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="sm:hidden border-t border-dark-200 flex bg-white/80 backdrop-blur-sm">
          {navItems.map(({ to, icon: Icon, label, exact }) => {
            const active = exact ? location.pathname === to : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-semibold transition-all duration-200 ${
                   active ? 'text-primary-600 bg-primary-50' : 'text-dark-400 hover:text-dark-600'
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            );
          })}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Cart Drawer */}
      <CartDrawer />
    </div>
  );
}
