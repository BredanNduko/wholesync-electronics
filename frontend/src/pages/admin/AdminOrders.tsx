import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, ChevronDown, ChevronUp, CheckCircle2,
  Truck, XCircle, Clock, Package, Hash, User, Phone,
  Building2, StickyNote, Save, ExternalLink
} from 'lucide-react';
import { adminApi, ordersApi } from '../../utils/api';
import { formatKES, formatDateTime } from '../../utils/format';
import { ORDER_STATUS_COLORS, PAYMENT_METHOD_LABELS, CATEGORY_ICONS } from '../../types';
import type { Order, OrderStatus, PaymentStatus } from '../../types';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUSES: PaymentStatus[] = ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'];

const STATUS_ICONS: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-3.5 h-3.5" />,
  CONFIRMED: <CheckCircle2 className="w-3.5 h-3.5" />,
  PROCESSING: <Package className="w-3.5 h-3.5" />,
  SHIPPED: <Truck className="w-3.5 h-3.5" />,
  DELIVERED: <CheckCircle2 className="w-3.5 h-3.5" />,
  CANCELLED: <XCircle className="w-3.5 h-3.5" />,
};

function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [adminNotes, setAdminNotes] = useState(order.adminNotes || '');
  const [mpesaRef, setMpesaRef] = useState(order.mpesaRef || '');
  const [bankRef, setBankRef] = useState(order.bankRef || '');
  const [bitcoinTxHash, setBitcoinTxHash] = useState(order.bitcoinTxHash || '');

  const mutation = useMutation({
    mutationFn: () => ordersApi.updateStatus(order.id, {
      status, paymentStatus, adminNotes, mpesaRef, bankRef, bitcoinTxHash
    } as any),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      qc.invalidateQueries({ queryKey: ['admin-products'] }); // cancelling returns stock
      toast.success('Order updated');
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'Failed to update order'),
  });

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-center p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="bg-white border-2 border-dark-200 rounded-2xl w-full max-w-2xl my-8 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b-2 border-dark-200 bg-gradient-to-r from-blue-50 to-white rounded-t-2xl">
          <div>
            <h2 className="font-display font-bold text-dark-800">Order Details</h2>
            <p className="font-mono text-orange-700 text-sm mt-1 font-bold">{order.orderNumber}</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-2"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto max-h-[70vh]">
          {/* Buyer info */}
          <div className="card p-4 grid sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-dark-500 mt-0.5" />
              <div>
                <p className="label">Buyer</p>
                <p className="text-dark-800 text-sm">{order.buyerName}</p>
                <p className="text-dark-500 text-xs">{order.buyerEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-dark-500 mt-0.5" />
              <div>
                <p className="label">Contact</p>
                <p className="text-dark-800 text-sm">{order.buyerPhone}</p>
                {order.buyerCompany && <p className="text-dark-500 text-xs flex items-center gap-1"><Building2 className="w-3 h-3" />{order.buyerCompany}</p>}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-dark-500 mt-0.5" />
              <div>
                <p className="label">Placed</p>
                <p className="text-dark-800 text-sm">{formatDateTime(order.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Hash className="w-4 h-4 text-dark-500 mt-0.5" />
              <div>
                <p className="label">Payment Method</p>
                <p className="text-dark-800 text-sm">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div>
            <p className="label mb-2">Order Items</p>
            <div className="space-y-2">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 bg-dark-50 rounded-lg p-3">
                  <span className="text-2xl">{CATEGORY_ICONS[item.product.category]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-dark-800 text-sm font-medium truncate">{item.product.name}</p>
                    <p className="text-dark-500 text-xs">{item.product.brand} · {item.product.sku}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="price-tag text-sm">{formatKES(Number(item.totalPrice))}</p>
                    <p className="text-dark-500 text-xs">{item.quantity} × {formatKES(Number(item.unitPrice))}</p>
                  </div>
                </div>
              ))}
              <div className="flex justify-between items-center pt-2 border-t border-dark-200">
                <span className="font-display font-semibold text-dark-800">Total</span>
                <span className="price-tag text-lg">{formatKES(Number(order.total))}</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="flex items-start gap-2">
              <StickyNote className="w-4 h-4 text-dark-500 mt-0.5" />
              <div>
                <p className="label">Buyer Notes</p>
                <p className="text-dark-700 text-sm">{order.notes}</p>
              </div>
            </div>
          )}

          {/* Update form */}
          <div className="border-t border-dark-200 pt-4 space-y-4">
            <p className="font-display font-semibold text-dark-800">Update Order</p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Order Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="input">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Payment Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)} className="input">
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Payment reference fields */}
            <div className="space-y-3">
              <p className="label">Payment References (fill when payment confirmed)</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-green-700 mb-1 block">M-Pesa Transaction ID</label>
                  <input value={mpesaRef} onChange={(e) => setMpesaRef(e.target.value)} className="input font-mono text-xs" placeholder="e.g. QHX7YRTK2P" />
                </div>
                <div>
                  <label className="text-xs text-blue-700 mb-1 block">Bank Transfer Ref</label>
                  <input value={bankRef} onChange={(e) => setBankRef(e.target.value)} className="input font-mono text-xs" placeholder="e.g. FT23091234567" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-orange-700 mb-1 block">Bitcoin TX Hash</label>
                  <input value={bitcoinTxHash} onChange={(e) => setBitcoinTxHash(e.target.value)} className="input font-mono text-xs" placeholder="e.g. 0x4a5f..." />
                </div>
              </div>
            </div>

            <div>
              <label className="label">Admin Notes (visible to buyer)</label>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={2}
                className="input resize-none"
                placeholder="Add tracking info, delivery instructions..."
              />
            </div>

            <div className="flex gap-3">
              <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {mutation.isPending
                  ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><Save className="w-4 h-4" />Save Changes</>}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function OrderRow({ order, onSelect }: { order: Order; onSelect: () => void }) {
  return (
    <tr className="hover:bg-dark-50 transition-colors cursor-pointer" onClick={onSelect}>
      <td className="px-4 py-3">
        <p className="font-mono text-primary-600 text-xs font-semibold">{order.orderNumber}</p>
        <p className="text-dark-500 text-xs mt-0.5">{formatDateTime(order.createdAt)}</p>
      </td>
      <td className="px-4 py-3">
        <p className="text-dark-700 text-sm">{order.buyerName}</p>
        {order.buyerCompany && <p className="text-dark-500 text-xs">{order.buyerCompany}</p>}
      </td>
      <td className="px-4 py-3 text-center hidden sm:table-cell">
        <span className="text-dark-500 text-sm font-mono">{order.items.length}</span>
      </td>
      <td className="px-4 py-3 text-right">
        <span className="price-tag text-sm">{formatKES(Number(order.total))}</span>
      </td>
      <td className="px-4 py-3 text-center hidden md:table-cell">
        <span className={clsx('badge flex items-center gap-1 justify-center', ORDER_STATUS_COLORS[order.status])}>
          {STATUS_ICONS[order.status]}{order.status}
        </span>
      </td>
      <td className="px-4 py-3 text-center hidden lg:table-cell">
        <span className={clsx('badge', {
          'badge-green': order.paymentStatus === 'PAID',
          'badge-red': order.paymentStatus === 'FAILED',
          'badge-orange': ['UNPAID','PENDING'].includes(order.paymentStatus),
          'badge-blue': order.paymentStatus === 'REFUNDED',
        })}>
          {order.paymentStatus}
        </span>
      </td>
      <td className="px-4 py-3 text-center">
        <button className="w-7 h-7 flex items-center justify-center text-dark-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors mx-auto">
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );
}

export function AdminOrders() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', { status: statusFilter, page }],
    queryFn: () => adminApi.orders({ status: statusFilter || undefined, page }).then((r) => r.data),
    refetchInterval: 20_000,
  });

  const orders: Order[] = data?.orders ?? [];
  const pagination = data?.pagination;

  // Client-side search filter
  const filtered = search
    ? orders.filter((o) =>
        o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        o.buyerName.toLowerCase().includes(search.toLowerCase()) ||
        (o.buyerCompany || '').toLowerCase().includes(search.toLowerCase())
      )
    : orders;

  const pendingCount = orders.filter((o) => o.status === 'PENDING').length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Orders</h1>
          <p className="text-dark-500 text-sm mt-1">
            {pagination?.total ?? 0} total
            {pendingCount > 0 && <span className="text-orange-700 ml-2">· {pendingCount} need attention</span>}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order #, buyer name..." className="input pl-10" />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {(['', ...ORDER_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={clsx(
                'px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex-shrink-0',
                statusFilter === s
                  ? 'bg-primary-100 border border-primary-300 text-primary-700'
                  : 'bg-dark-200 border border-dark-300 text-dark-500'
              )}
            >
              {s === '' ? 'All' : s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-200 bg-dark-50">
                <th className="text-left px-4 py-3 label">Order #</th>
                <th className="text-left px-4 py-3 label">Buyer</th>
                <th className="text-center px-4 py-3 label hidden sm:table-cell">Items</th>
                <th className="text-right px-4 py-3 label">Total</th>
                <th className="text-center px-4 py-3 label hidden md:table-cell">Status</th>
                <th className="text-center px-4 py-3 label hidden lg:table-cell">Payment</th>
                <th className="text-center px-4 py-3 label">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-200">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {[1,2,3,4,5,6,7].map(j => <td key={j} className="px-4 py-3"><div className="h-4 bg-dark-100 rounded animate-pulse" /></td>)}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-dark-500">No orders found</td></tr>
              ) : (
                filtered.map((order) => (
                  <OrderRow key={order.id} order={order} onSelect={() => setSelectedOrder(order)} />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-200">
            <p className="text-dark-500 text-xs">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, pagination.total)} of {pagination.total}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-40">Prev</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= pagination.total} className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
