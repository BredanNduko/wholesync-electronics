import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, ChevronDown, ChevronUp, Clock, CheckCircle2,
  Truck, XCircle, Tag, Calendar, Hash
} from 'lucide-react';
import { ordersApi } from '../../utils/api';
import { formatKES, formatDateTime } from '../../utils/format';
import { ORDER_STATUS_COLORS, PAYMENT_METHOD_LABELS, CATEGORY_ICONS } from '../../types';
import type { Order } from '../../types';
import clsx from 'clsx';

const STATUS_ICONS: Record<string, React.ReactNode> = {
  PENDING: <Clock className="w-3.5 h-3.5" />,
  CONFIRMED: <CheckCircle2 className="w-3.5 h-3.5" />,
  PROCESSING: <Package className="w-3.5 h-3.5" />,
  SHIPPED: <Truck className="w-3.5 h-3.5" />,
  DELIVERED: <CheckCircle2 className="w-3.5 h-3.5" />,
  CANCELLED: <XCircle className="w-3.5 h-3.5" />,
};

function OrderRow({ order }: { order: Order }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card overflow-hidden hover:shadow-lg transition-all duration-300">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-4 p-4 text-left hover:bg-dark-100 transition-colors duration-200"
      >
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <p className="font-mono text-primary-600 text-sm font-bold">{order.orderNumber}</p>
            <p className="text-dark-500 text-xs mt-0.5 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={clsx('badge-purple flex items-center gap-1', ORDER_STATUS_COLORS[order.status])}>
              {STATUS_ICONS[order.status]}
              {order.status}
            </span>
            <span className="badge-blue">
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </span>
            <span className={clsx(
              'badge',
              order.paymentStatus === 'PAID' ? 'badge-green' :
              order.paymentStatus === 'FAILED' ? 'badge-red' : 'badge-orange'
            )}>
              {order.paymentStatus}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <p className="price-tag text-sm">{formatKES(Number(order.total))}</p>
            <p className="text-dark-500 text-xs">{order.items.length} item{order.items.length !== 1 ? 's' : ''}</p>
          </div>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-navy-700"
          >
            <div className="p-4 space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 bg-navy-800 rounded-lg p-3">
                  <span className="text-2xl">{CATEGORY_ICONS[item.product.category]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-200 text-sm font-medium truncate">{item.product.name}</p>
                    <p className="text-slate-500 text-xs">{item.product.brand} · SKU: {item.product.sku}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="price-tag text-sm">{formatKES(Number(item.totalPrice))}</p>
                    <p className="text-slate-500 text-xs">{item.quantity} × {formatKES(Number(item.unitPrice))}</p>
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <p className="label">Buyer</p>
                  <p className="text-slate-300 text-sm">{order.buyerName}</p>
                  {order.buyerCompany && <p className="text-slate-500 text-xs">{order.buyerCompany}</p>}
                  <p className="text-slate-500 text-xs">{order.buyerPhone}</p>
                </div>
                {order.notes && (
                  <div>
                    <p className="label">Notes</p>
                    <p className="text-slate-400 text-sm">{order.notes}</p>
                  </div>
                )}
                {order.adminNotes && (
                  <div>
                    <p className="label">Admin Notes</p>
                    <p className="text-cyan-400 text-sm">{order.adminNotes}</p>
                  </div>
                )}
              </div>

              {/* Payment refs */}
              {(order.mpesaRef || order.bankRef || order.bitcoinTxHash) && (
                <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3">
                  <p className="label text-green-400 mb-1">Payment Reference</p>
                  {order.mpesaRef && <p className="font-mono text-sm text-green-400">M-Pesa: {order.mpesaRef}</p>}
                  {order.bankRef && <p className="font-mono text-sm text-green-400">Bank: {order.bankRef}</p>}
                  {order.bitcoinTxHash && <p className="font-mono text-xs text-green-400 break-all">BTC TX: {order.bitcoinTxHash}</p>}
                </div>
              )}

              <div className="flex justify-between items-center pt-2 border-t border-navy-700">
                <span className="text-slate-400 text-sm">Order Total</span>
                <span className="price-tag text-lg">{formatKES(Number(order.total))}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function BuyerOrders() {
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => ordersApi.list().then((r) => r.data),
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-6">
        <h1 className="section-title">My Orders</h1>
        <p className="text-slate-500 text-sm mt-1">{orders.length} order{orders.length !== 1 ? 's' : ''} placed</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="card h-20 animate-pulse" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500 font-display">No orders yet</p>
          <p className="text-slate-600 text-sm mt-1">Your placed orders will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => <OrderRow key={order.id} order={order} />)}
        </div>
      )}
    </div>
  );
}
