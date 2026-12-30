import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShoppingCart, Plus, Minus, Trash2, ArrowRight, Tag } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { formatKES } from '../../utils/format';
import toast from 'react-hot-toast';

export function CartDrawer() {
  const { cart, isOpen, closeCart, removeItem, updateItem, total, itemCount } = useCartStore();
  const navigate = useNavigate();

  const handleCheckout = () => {
    closeCart();
    navigate('/store/checkout');
  };

  // Adding past the stock is refused by the API, so say why.
  const changeQty = (productId: string, quantity: number) =>
    updateItem(productId, quantity).catch((err) => toast.error(err?.response?.data?.error || 'Could not change the quantity'));

  const items = cart?.items ?? [];
  const cartTotal = total();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-white border-l-2 border-dark-200 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b-2 border-dark-200 bg-gradient-to-r from-primary-50 to-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-md shadow-primary-500/20">
                  <ShoppingCart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="font-display font-bold text-dark-800 block leading-none">Order Summary</span>
                  {itemCount() > 0 && (
                    <span className="badge-purple text-xs mt-0.5">{itemCount()} items</span>
                  )}
                </div>
              </div>
              <button onClick={closeCart} aria-label="Close" className="btn-ghost p-2">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center">
                    <ShoppingCart className="w-10 h-10 text-primary-500" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-dark-800 text-lg">Your cart is empty</p>
                    <p className="text-dark-500 text-sm mt-1">Add products from the store to get started</p>
                  </div>
                  <button onClick={closeCart} className="btn-primary text-sm px-6">
                    Browse Products
                  </button>
                </div>
              ) : (
                items.map((item) => {
                  const isBulk = item.quantity >= item.product.bulkMinQty;
                  const unitPrice = isBulk ? item.product.priceBulk : item.product.priceUnit;
                  const lineTotal = unitPrice * item.quantity;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="card p-4 hover:border-primary-200 transition-all duration-300"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-semibold text-dark-800 text-sm truncate">{item.product.name}</p>
                          <p className="text-dark-500 text-xs mt-0.5">{item.product.brand} • {item.product.sku}</p>
                          {isBulk && (
                            <div className="flex items-center gap-1 mt-1">
                              <Tag className="w-3 h-3 text-green-700" />
                              <span className="text-green-700 text-xs font-semibold">Bulk price applied</span>
                            </div>
                          )}
                        </div>
                        <button
                          aria-label="Remove from order"
                          onClick={() => { removeItem(item.productId); toast.success('Item removed'); }}
                          className="text-dark-400 hover:text-red-500 transition-colors p-1.5 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        {/* Quantity controls */}
                        <div className="flex items-center gap-2">
                          <button
                            aria-label="One less"
                            onClick={() => changeQty(item.productId, item.quantity - 1)}
                            className="w-8 h-8 bg-dark-100 hover:bg-dark-200 rounded-lg flex items-center justify-center text-dark-600 hover:text-dark-800 transition-all duration-200 border border-dark-200"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono text-sm text-dark-800 w-8 text-center font-bold">{item.quantity}</span>
                          <button
                            aria-label="One more"
                            onClick={() => changeQty(item.productId, item.quantity + 1)}
                            className="w-8 h-8 bg-dark-100 hover:bg-dark-200 rounded-lg flex items-center justify-center text-dark-600 hover:text-dark-800 transition-all duration-200 border border-dark-200"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="price-tag text-base">{formatKES(lineTotal)}</p>
                          <p className="text-dark-500 text-xs font-medium">{formatKES(unitPrice)} × {item.quantity}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t-2 border-dark-200 p-5 space-y-4 bg-gradient-to-t from-dark-50/50 to-white">
                {/* Totals */}
                <div className="space-y-2">
                  {items.map((item) => {
                    const isBulk = item.quantity >= item.product.bulkMinQty;
                    const bulkSaving = isBulk ? (item.product.priceUnit - item.product.priceBulk) * item.quantity : 0;
                    if (!isBulk) return null;
                    return (
                      <div key={item.id} className="flex justify-between text-xs text-green-700 font-semibold">
                        <span>{item.product.brand} bulk saving</span>
                        <span>-{formatKES(bulkSaving)}</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between items-center pt-3 border-t-2 border-dark-200">
                    <span className="font-display font-bold text-dark-800 text-lg">Total</span>
                    <span className="price-tag text-2xl">{formatKES(cartTotal)}</span>
                  </div>
                </div>

                <button onClick={handleCheckout} className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base animate-interactive">
                  Proceed to Checkout <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
