import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Package, ShoppingCart, Users, TrendingUp,
  AlertTriangle, Clock, ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../utils/api';
import { formatKES, formatDateTime, stockStatus } from '../../utils/format';
import { ORDER_STATUS_COLORS, CATEGORY_ICONS } from '../../types';
import clsx from 'clsx';

function StatCard({ icon: Icon, label, value, sub, color, iconBg }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color: string; iconBg?: string;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4, scale: 1.02 }} className="stat-card">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg || color} shadow-sm`}>
        <Icon className="w-6 h-6" />
      </div>
      <p className="font-display font-bold text-3xl text-dark-800">{value}</p>
      <p className="text-dark-500 text-sm font-medium mt-1">{label}</p>
      {sub && <p className="text-dark-400 text-xs mt-1">{sub}</p>}
    </motion.div>
  );
}

export function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.dashboard().then((r) => r.data),
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div>
        <h1 className="section-title mb-6">Dashboard</h1>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[1,2,3,4].map(i => <div key={i} className="card h-28 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const { stats, recentOrders = [], lowStockProducts = [] } = data || {};

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="section-title">Dashboard</h1>
        <span className="text-slate-600 text-xs font-mono">Auto-refreshes every 30s</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Active Products" value={stats?.totalProducts ?? 0} color="text-primary-600" iconBg="bg-primary-100 border-2 border-primary-200" />
        <StatCard icon={ShoppingCart} label="Total Orders" value={stats?.totalOrders ?? 0} sub={`${stats?.pendingOrders ?? 0} pending`} color="text-accent-orange" iconBg="bg-orange-100 border-2 border-orange-200" />
        <StatCard icon={Users} label="Registered Buyers" value={stats?.totalUsers ?? 0} color="text-primary-600" iconBg="bg-primary-100 border-2 border-primary-200" />
        <StatCard icon={TrendingUp} label="Revenue This Month" value={formatKES(stats?.monthlyRevenue ?? 0)} sub="Paid orders only" color="text-accent-green" iconBg="bg-green-100 border-2 border-green-200" />
      </div>

        <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-dark-800 text-xl">Recent Orders</h2>
            <Link to="/admin/orders" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1 font-semibold group">
              View all <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentOrders.length === 0 ? (
              <div className="card py-10 text-center text-slate-600">No orders yet</div>
            ) : recentOrders.slice(0, 6).map((order) => (
              <div key={order.id} className="card p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-navy-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-primary-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-cyan-400 text-xs font-semibold">{order.orderNumber}</p>
                    <p className="text-slate-500 text-xs truncate">{order.buyerName} {order.buyerCompany ? `· ${order.buyerCompany}` : ''}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={clsx('badge text-xs', ORDER_STATUS_COLORS[order.status])}>{order.status}</span>
                  <span className="price-tag text-xs">{formatKES(Number(order.total))}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h2 className="font-display font-semibold text-slate-200">Low Stock Alerts</h2>
          </div>
          <div className="space-y-2">
            {lowStockProducts.length === 0 ? (
              <div className="card py-10 text-center text-slate-600 text-sm">All stock levels healthy</div>
            ) : lowStockProducts.map((product) => {
              const st = stockStatus(product.stockQty);
              return (
                <div key={product.id} className="card p-3 flex items-center gap-3">
                  <span className="text-xl flex-shrink-0">{CATEGORY_ICONS[product.category]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-300 text-xs font-medium truncate">{product.name}</p>
                    <p className="text-slate-600 text-xs">{product.brand}</p>
                  </div>
                  <div className={`font-mono text-sm font-bold flex-shrink-0 ${st.color}`}>
                    {product.stockQty}
                  </div>
                </div>
              );
            })}
            {lowStockProducts.length > 0 && (
                <Link to="/admin/products" className="text-primary-600 hover:text-primary-700 text-xs flex items-center gap-1 px-1">
                Manage stock <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
