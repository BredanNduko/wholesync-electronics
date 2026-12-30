import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    try {
      await register({ name: form.name, email: form.email, phone: form.phone, company: form.company, password: form.password });
      toast.success('Account created! Welcome to WholesSync.');
      navigate('/store');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Registration failed');
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="min-h-screen bg-accent-gray flex items-center justify-center p-4 bg-grid bg-mesh relative">
      {/* Decorative blobs */}
      <div className="absolute top-10 right-10 w-72 h-72 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-accent-green/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6 group">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-xl shadow-primary-500/30 group-hover:scale-110 transition-transform duration-300">
              <Zap className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-3xl text-gradient">WholesSync</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-dark-800 mb-2">Create Buyer Account</h1>
          <p className="text-dark-500 text-sm font-medium">Access wholesale prices and live inventory</p>
        </div>

        <div className="card glow-border p-8 sm:p-10">
          {error && (
            <div className="flex items-center gap-3 bg-red-50 border-2 border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm font-medium animate-fade-in">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Full Name *</label>
                <input type="text" value={form.name} onChange={set('name')} placeholder="John Kamau" className="input" required />
              </div>
              <div className="col-span-2">
                <label className="label">Email *</label>
                <input type="email" value={form.email} onChange={set('email')} placeholder="john@company.co.ke" className="input" required />
              </div>
              <div>
                <label className="label">Phone</label>
                <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+254700000000" className="input" />
              </div>
              <div>
                <label className="label">Company</label>
                <input type="text" value={form.company} onChange={set('company')} placeholder="Your Company" className="input" />
              </div>
              <div>
                <label className="label">Password *</label>
                <input type="password" value={form.password} onChange={set('password')} placeholder="8 or more characters" className="input" required />
              </div>
              <div>
                <label className="label">Confirm Password *</label>
                <input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} placeholder="Repeat password" className="input" required />
              </div>
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 mt-2 text-base animate-interactive">
              {isLoading ? <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" /> : 'Create Account'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-dark-500 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 hover:text-primary-800 font-bold transition-colors">Sign in</Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
