import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const signIn = async (withEmail: string, withPassword: string) => {
    setError('');
    try {
      await login(withEmail, withPassword);
      const user = useAuthStore.getState().user;
      toast.success(`Welcome back, ${user?.name?.split(' ')[0]}!`);
      navigate(user?.role === 'ADMIN' ? '/admin' : '/store');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Login failed. Please try again.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email, password);
  };

  return (
    <div className="min-h-screen bg-accent-gray flex items-center justify-center p-4 bg-grid bg-mesh relative">
      {/* Decorative blobs */}
      <div className="absolute top-10 left-10 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6 group">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-xl shadow-primary-500/30 group-hover:scale-110 transition-transform duration-300">
              <Zap className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-3xl text-gradient">WholesSync</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-dark-800 mb-2">Welcome back</h1>
          <p className="text-dark-500 text-sm font-medium">Access wholesale pricing and inventory</p>
        </div>

        <div className="card glow-border p-8 sm:p-10">
          {error && (
            <div className="flex items-center gap-3 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm font-medium animate-fade-in">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="input"
                  required
                  autoFocus
                />
              </div>
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input pr-12"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base animate-interactive"
            >
              {isLoading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-dark-500 font-medium">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-800 font-bold transition-colors">
              Register here
            </Link>
          </div>

          {__DEMO__ && (
            <div className="mt-5 pt-5 border-t-2 border-dark-100">
              <p className="text-sm text-dark-500 text-center mb-3 font-medium">Look around the demo as</p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" disabled={isLoading} onClick={() => signIn('buyer@demo.wholesync', 'demo')} className="btn-secondary px-3">
                  A buyer
                </button>
                <button type="button" disabled={isLoading} onClick={() => signIn('admin@demo.wholesync', 'demo')} className="btn-secondary px-3">
                  The admin
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
