import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Plus, Minus, Tag, Package, AlertTriangle } from 'lucide-react';
import type { Product } from '../../types';
import { formatKES, getAvailableStock, stockStatus } from '../../utils/format';
import { useCartStore } from '../../store/cartStore';
import { CATEGORY_ICONS } from '../../types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface Props {
  product: Product;
}

export function ProductCard({ product }: Props) {
  const available = getAvailableStock(product);
  const [chosenQty, setQty] = useState(product.bulkMinQty);
  const qty = Math.max(1, Math.min(chosenQty, available));
  const { addItem, openCart } = useCartStore();
  const [adding, setAdding] = useState(false);

  const stock = stockStatus(available);
  const isBulkQty = qty >= product.bulkMinQty;
  const activePrice = isBulkQty ? product.priceBulk : product.priceUnit;
  const lineTotal = activePrice * qty;
  const saving = isBulkQty ? (product.priceUnit - product.priceBulk) * qty : 0;

  const handleAdd = async () => {
    if (available === 0) return;
    setAdding(true);
    try {
      await addItem(product.id, qty);
      toast.success(`${qty}× ${product.name} added to cart`);
      openCart();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to add item');
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.02 }}
      className="card-hover flex flex-col h-full p-4"
    >
      {/* Image / Category header */}
      <div className="bg-gradient-to-br from-dark-100 to-white rounded-xl mb-4 flex items-center justify-center h-36 relative overflow-hidden border border-dark-200">
        <div className="text-5xl filter drop-shadow-sm">{CATEGORY_ICONS[product.category]}</div>
        {product.isFeatured && (
          <div className="absolute top-2 left-2 badge-purple text-xs font-bold">Featured</div>
        )}
        <div className={clsx('absolute top-2 right-2 text-xs font-bold px-2 py-1 rounded-lg shadow-sm', stock.bgColor)}>
          {stock.label}
        </div>
      </div>

      {/* Info */}
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <p className="text-dark-500 text-xs font-mono uppercase tracking-wide font-semibold">{product.brand}</p>
            <h3 className="font-display font-bold text-dark-800 text-sm leading-tight mt-0.5">{product.name}</h3>
          </div>
        </div>
        <p className="text-dark-500 text-xs leading-relaxed mb-3 line-clamp-2">{product.description}</p>

        {/* Specs preview */}
        {product.specs && (
          <div className="flex flex-wrap gap-1 mb-3">
            {Object.entries(product.specs).slice(0, 3).map(([k, v]) => (
              <span key={k} className="text-xs bg-white border border-dark-200 text-dark-600 rounded-lg px-2 py-1 font-mono font-medium">
                {v as string}
              </span>
            ))}
          </div>
        )}

        {/* Price tiers */}
        <div className="bg-white rounded-xl p-3 mb-3 space-y-1.5 border border-dark-200">
          <div className="flex justify-between items-center text-xs">
            <span className="text-dark-500">Unit price</span>
            <span className="font-mono text-dark-700 font-semibold">{formatKES(product.priceUnit)}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-green-700 flex items-center gap-1 font-semibold">
              <Tag className="w-3 h-3" /> Bulk (≥{product.bulkMinQty} units)
            </span>
            <span className="font-mono text-green-700 font-bold">{formatKES(product.priceBulk)}</span>
          </div>
          <div className="flex justify-between items-center text-xs border-t border-dark-200 pt-1.5">
            <span className="flex items-center gap-1">
              <Package className="w-3 h-3 text-dark-400" />
              <span className="text-dark-500">Stock</span>
            </span>
            <span className={clsx('font-mono font-bold', stock.color)}>{available} units</span>
          </div>
        </div>
      </div>

      {/* Add to cart */}
      <div className="space-y-3">
        {/* Quantity selector */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              aria-label="One less"
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="w-9 h-9 bg-white hover:bg-dark-100 rounded-lg flex items-center justify-center text-dark-600 hover:text-dark-800 transition-all duration-200 border-2 border-dark-200 hover:border-primary-300 shadow-sm"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-sm text-dark-800 w-8 text-center font-bold">{qty}</span>
            <button
              aria-label="One more"
              onClick={() => setQty(Math.min(available, qty + 1))}
              disabled={qty >= available}
              className="w-9 h-9 bg-white hover:bg-dark-100 disabled:opacity-40 rounded-lg flex items-center justify-center text-dark-600 hover:text-dark-800 transition-all duration-200 border-2 border-dark-200 disabled:border-dark-100 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-right">
            <div className="price-tag text-sm">{formatKES(lineTotal)}</div>
            {saving > 0 && (
              <div className="text-green-700 text-xs font-semibold">Save {formatKES(saving)}</div>
            )}
          </div>
        </div>

        {isBulkQty && (
          <div className="flex items-center gap-1.5 text-xs text-green-700 font-semibold bg-green-50 py-1.5 px-2 rounded-lg border border-green-200">
            <Tag className="w-3 h-3" />
            <span>Bulk price applied — {formatKES(product.priceUnit - product.priceBulk)}/unit off</span>
          </div>
        )}

        <button
          onClick={handleAdd}
          disabled={available === 0 || adding}
          className={clsx(
            'w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-display font-bold transition-all duration-300',
            available === 0
              ? 'bg-dark-200 text-dark-400 cursor-not-allowed'
              : 'btn-primary animate-interactive'
          )}
        >
          {adding ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              {available === 0 ? 'Out of Stock' : 'Add to Order'}
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
