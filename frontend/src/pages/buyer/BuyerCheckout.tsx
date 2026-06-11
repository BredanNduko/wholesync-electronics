import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CreditCard, Smartphone, Bitcoin, Building2, AlertCircle, CheckCircle2, Tag } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { ordersApi } from '../../utils/api';
import { formatKES } from '../../utils/format';
import type { PaymentMethod } from '../../types';
import { PAYMENT_METHOD_LABELS } from '../../types';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const PAYMENT_OPTIONS: { method: PaymentMethod; icon: React.ReactNode; desc: string; available: boolean }[] = [
  {
    method: 'MPESA',
    icon: <Smartphone className="w-5 h-5" />,
    desc: 'Pay via Safaricom M-Pesa. Instant confirmation.',
    available: false, // placeholder
  },
  {
    method: 'BANK_TRANSFER',
    icon: <Building2 className="w-5 h-5" />,
    desc: 'Direct bank transfer. 1-2 business days.',
    available: false,
  },
  {
    method: 'BITCOIN',
    icon: <Bitcoin className="w-5 h-5" />,
    desc: 'Pay with Bitcoin. Auto-confirmed on-chain.',
    available: false,
  },
];

export function BuyerCheckout() {
  const { cart, total, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MPESA');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    company: user?.company || '',
  });

  const items = cart?.items ?? [];
  const cartTotal = total();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-slate-400 text-lg">Your cart is empty.</p>
        <button onClick={() => navigate('/store')} className="btn-primary mt-4">
          Back to Store
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const order = await ordersApi.create({
        paymentMethod,
        notes,
        buyerName: form.name,
        buyerEmail: form.email,
        buyerPhone: form.phone,
        buyerCompany: form.company,
      });
      await clearCart();
      toast.success(`Order ${order.data.orderNumber} placed successfully!`);
      navigate('/store/orders');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <button onClick={() => navigate(-1)} className="btn-ghost flex items-center gap-2 mb-6 text-sm">
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </button>

      <h1 className="section-title mb-6">Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Contact + Payment */}
          <div className="lg:col-span-2 space-y-6">
            {/* Contact info */}
            <div className="card p-5">
              <h2 className="font-display font-semibold text-slate-200 mb-4">Buyer Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Full Name *</label>
                  <input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="input" required />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="input" required />
                </div>
                <div>
                  <label className="label">Phone Number *</label>
                  <input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+254700000000" className="input" required />
                </div>
                <div>
                  <label className="label">Company (optional)</label>
                  <input value={form.company} onChange={(e) => setForm(f => ({ ...f, company: e.target.value }))} className="input" />
                </div>
                <div className="col-span-2">
                  <label className="label">Order Notes (optional)</label>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Delivery address, special instructions..." className="input resize-none" />
                </div>
              </div>
            </div>

            {/* Payment method */}
            <div className="card p-5">
              <h2 className="font-display font-semibold text-slate-200 mb-2">Payment Method</h2>
              <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mb-4">
                <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <p className="text-amber-400 text-xs">Payment integrations coming soon. Select your preferred method — our team will send payment instructions.</p>
              </div>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map(({ method, icon, desc }) => (
                  <motion.button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    whileTap={{ scale: 0.99 }}
                    className={clsx(
                      'w-full flex items-center gap-4 p-4 rounded-xl border transition-all text-left',
                      paymentMethod === method
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-dark-200 bg-dark-50 hover:border-dark-300'
                    )}
                  >
                    <div className={clsx(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      method === 'MPESA' ? 'bg-accent-green/10 text-accent-green' :
                      method === 'BANK_TRANSFER' ? 'bg-primary-100 text-primary-600' :
                      'bg-accent-orange/10 text-accent-orange'
                    )}>
                      {icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-medium text-slate-200 text-sm">{PAYMENT_METHOD_LABELS[method]}</span>
                        <span className="badge bg-navy-700 text-slate-500 text-xs">Coming Soon</span>
                      </div>
                      <p className="text-slate-500 text-xs mt-0.5">{desc}</p>
                    </div>
                      <div className={clsx(
                        'w-4 h-4 rounded-full border-2 flex-shrink-0',
                        paymentMethod === method ? 'border-primary-500 bg-primary-500' : 'border-dark-300'
                      )} />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Order summary */}
          <div className="space-y-4">
            <div className="card p-5 sticky top-24">
              <h2 className="font-display font-semibold text-slate-200 mb-4">Order Summary</h2>

              <div className="space-y-3 max-h-64 overflow-y-auto">
                {items.map((item) => {
                  const isBulk = item.quantity >= item.product.bulkMinQty;
                  const unitPrice = isBulk ? item.product.priceBulk : item.product.priceUnit;
                  const lineTotal = unitPrice * item.quantity;
                  return (
                    <div key={item.id} className="flex items-start justify-between gap-2 text-sm">
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-300 text-xs font-medium truncate">{item.product.name}</p>
                        <p className="text-slate-600 text-xs">Qty: {item.quantity} × {formatKES(unitPrice)}</p>
                        {isBulk && <p className="text-green-400 text-xs flex items-center gap-1"><Tag className="w-2.5 h-2.5" />Bulk</p>}
                      </div>
                      <span className="price-tag text-xs whitespace-nowrap">{formatKES(lineTotal)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-navy-600 mt-4 pt-4 space-y-2">
                <div className="flex justify-between text-sm text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatKES(cartTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Payment via</span>
                  <span className="text-primary-600 font-medium">{PAYMENT_METHOD_LABELS[paymentMethod]}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-navy-600">
                  <span className="font-display font-semibold text-slate-100">Total</span>
                  <span className="price-tag text-xl">{formatKES(cartTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-5"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-navy-900/30 border-t-navy-900 rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Place Order
                  </>
                )}
              </button>

              <p className="text-slate-600 text-xs text-center mt-3">
                By placing this order you agree to our wholesale terms.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
