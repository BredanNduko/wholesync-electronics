import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Shield, Package, TrendingUp, ChevronRight, Cpu, Monitor, Smartphone, Tablet, Tv, Server } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

const TICKER_ITEMS = [
  { label: 'Dell Latitude 5540', qty: 85, price: 'KES 185,000' },
  { label: 'iPhone 15 Pro', qty: 45, price: 'KES 185,000' },
  { label: 'Samsung A54 5G', qty: 200, price: 'KES 42,000' },
  { label: 'HP Z4 G5 Workstation', qty: 12, price: 'KES 780,000' },
  { label: 'Samsung 55" 4K TV', qty: 28, price: 'KES 125,000' },
  { label: 'iPad Air 5th Gen', qty: 30, price: 'KES 95,000' },
  { label: 'Lenovo ThinkPad X1', qty: 20, price: 'KES 320,000' },
  { label: 'Tecno Camon 20 Pro', qty: 150, price: 'KES 28,000' },
];

const CATEGORIES = [
  { icon: Cpu, label: 'Laptops', count: '12 models', color: 'from-blue-500/20 to-cyan-500/20' },
  { icon: Monitor, label: 'Desktops', count: '8 models', color: 'from-primary-500/20 to-blue-500/20' },
  { icon: Server, label: 'Workstations', count: '5 models', color: 'from-green-500/20 to-teal-500/20' },
  { icon: Tv, label: 'Televisions', count: '10 models', color: 'from-orange-500/20 to-red-500/20' },
  { icon: Smartphone, label: 'Phones', count: '20 models', color: 'from-amber-500/20 to-orange-500/20' },
  { icon: Tablet, label: 'Tablets', count: '6 models', color: 'from-emerald-500/20 to-green-500/20' },
];

export function LandingPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [tickerPos, setTickerPos] = useState(0);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin' : '/store');
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-accent-gray overflow-hidden">
      {/* Stock Ticker */}
      <div className="bg-white border-b border-primary-200 py-2.5 overflow-hidden shadow-sm">
        <div className="flex animate-ticker whitespace-nowrap">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-3 px-8 text-sm">
               <span className="text-primary-600 font-display font-semibold">{item.label}</span>
              <span className="text-dark-300">•</span>
              <span className="font-mono text-dark-600">QTY: {item.qty}</span>
              <span className="text-dark-300">•</span>
              <span className="font-mono text-accent-orange font-bold">{item.price}</span>
              <span className="text-dark-200 mx-4">|</span>
            </span>
          ))}
        </div>
      </div>

      {/* Nav */}
      <nav className="border-b border-dark-200 bg-white/90 backdrop-blur-md sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-xl text-gradient">WholesSync</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-sm">Sign In</Link>
            <Link to="/register" className="btn-primary text-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 bg-grid bg-mesh">
        {/* Glow effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-blue-500/8 rounded-full blur-3xl pointer-events-none animate-float" />
         <div className="absolute top-20 right-10 w-72 h-72 bg-primary-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-20 left-10 w-64 h-64 bg-accent-green/5 rounded-full blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="text-center relative z-10"
        >
          <div className="inline-flex items-center gap-2 badge-purple mb-6 py-2 px-5 text-sm">
            <span className="w-2 h-2 bg-primary-500 rounded-full animate-pulse" />
            <span>Kenya's Premier Wholesale Electronics Platform</span>
          </div>

          <h1 className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl text-dark-900 leading-tight mb-6">
            Bulk Electronics<br />
            <span className="text-gradient">Trade Floor</span>
          </h1>
          <p className="text-dark-500 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Access wholesale pricing on laptops, phones, workstations and more.
            Built for volume buyers — see live stock, calculate order costs instantly.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="btn-primary flex items-center gap-2 text-base px-8 py-3.5 animate-interactive">
              Start Buying <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/login" className="btn-secondary flex items-center gap-2 text-base px-8 py-3.5 animate-interactive">
              View Catalogue <ChevronRight className="w-5 h-5" />
            </Link>
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-20"
        >
          {[
            { value: '500+', label: 'Products', color: 'text-primary-600' },
            { value: 'KES 28K', label: 'Starting Price', color: 'text-accent-orange' },
            { value: '6', label: 'Categories', color: 'text-primary-500' },
            { value: '24hr', label: 'Order Processing', color: 'text-accent-green' },
          ].map((stat) => (
            <div key={stat.label} className="stat-card text-center animate-interactive">
              <div className={`font-display font-bold text-3xl ${stat.color}`}>{stat.value}</div>
              <div className="text-dark-500 text-sm mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Categories */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="section-title mb-3">Product Categories</h2>
          <p className="text-dark-500 font-medium">Wholesale pricing across 6 major electronics categories</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {CATEGORIES.map(({ icon: Icon, label, count, color }, idx) => (
            <motion.div
              key={label}
              whileHover={{ scale: 1.05, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`card-hover bg-gradient-to-br ${color} border-dark-200 flex flex-col items-center text-center gap-3 py-6 animate-float`}
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <div className="w-12 h-12 bg-white/80 rounded-xl flex items-center justify-center shadow-sm">
                <Icon className="w-6 h-6 text-primary-500" />
              </div>
              <div>
                <div className="font-display font-semibold text-dark-800 text-sm">{label}</div>
                <div className="text-dark-500 text-xs font-medium">{count}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-dark-200 bg-white/50">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: Package,
              title: 'Live Stock Visibility',
              desc: 'Real-time inventory counts. Know exactly what\'s available before you order.',
              color: 'bg-primary-500/10 text-primary-600 border-primary-200',
            },
            {
              icon: TrendingUp,
              title: 'Bulk Pricing Tiers',
              desc: 'Automatic bulk discounts applied when you hit quantity thresholds.',
               color: 'bg-primary-500/10 text-primary-600 border-primary-200',
            },
            {
              icon: Shield,
              title: 'Multiple Payment Options',
              desc: 'Pay via M-Pesa, Bank Transfer, or Bitcoin. More options coming soon.',
              color: 'bg-accent-green/10 text-accent-green border-green-200',
            },
          ].map(({ icon: Icon, title, desc, color }) => (
            <motion.div
              key={title}
              whileHover={{ y: -5 }}
              className="card p-6 flex gap-4 group"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${color} group-hover:scale-110 transition-transform duration-300`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-dark-800 mb-1.5 text-lg">{title}</h3>
                <p className="text-dark-500 text-sm leading-relaxed">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-dark-200 bg-white/70 backdrop-blur-sm py-8 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center shadow-md shadow-primary-500/20">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-dark-800">WholesSync</span>
          </div>
          <p className="text-dark-400 text-sm font-medium">© 2024 WholesSync. Nairobi, Kenya.</p>
        </div>
      </footer>
    </div>
  );
}
