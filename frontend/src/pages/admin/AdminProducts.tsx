import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Pencil, Trash2, X, Save,
  Package, ChevronDown, ChevronUp, AlertTriangle, Tag
} from 'lucide-react';
import { productsApi } from '../../utils/api';
import { formatKES, stockStatus } from '../../utils/format';
import { CATEGORY_LABELS, CATEGORY_ICONS } from '../../types';
import type { Product, Category } from '../../types';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const CATEGORY_OPTIONS = Object.keys(CATEGORY_LABELS) as Category[];

const EMPTY_FORM = {
  name: '', brand: '', model: '', category: 'LAPTOP' as Category,
  description: '', sku: '',
  priceUnit: '', priceBulk: '', bulkMinQty: '10',
  stockQty: '0',
  specs: '{}',
  isFeatured: false, isActive: true,
};

function ProductModal({ product, onClose }: { product?: Product; onClose: () => void }) {
  const qc = useQueryClient();
  const isEdit = !!product;
  const [form, setForm] = useState(isEdit ? {
    name: product.name,
    brand: product.brand,
    model: product.model,
    category: product.category,
    description: product.description,
    sku: product.sku,
    priceUnit: String(product.priceUnit),
    priceBulk: String(product.priceBulk),
    bulkMinQty: String(product.bulkMinQty),
    stockQty: String(product.stockQty),
    specs: JSON.stringify(product.specs, null, 2),
    isFeatured: product.isFeatured,
    isActive: product.isActive,
  } : EMPTY_FORM);
  const [stockReason, setStockReason] = useState('');
  const [specsError, setSpecsError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: any) => isEdit
      ? productsApi.update(product!.id, { ...data, stockReason })
      : productsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(isEdit ? 'Product updated' : 'Product created');
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.error || 'Failed to save product'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let parsedSpecs: object = {};
    try {
      parsedSpecs = JSON.parse(form.specs);
      setSpecsError('');
    } catch {
      setSpecsError('Invalid JSON in specs');
      return;
    }
    mutation.mutate({
      ...form,
      priceUnit: parseFloat(form.priceUnit),
      priceBulk: parseFloat(form.priceBulk),
      bulkMinQty: parseInt(form.bulkMinQty),
      stockQty: parseInt(form.stockQty),
      specs: parsedSpecs,
    });
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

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
          <div className="flex items-center justify-between p-5 border-b-2 border-dark-200 bg-gradient-to-r from-blue-50 to-white rounded-t-2xl">
            <h2 className="font-display font-bold text-dark-800 text-lg">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
            <button onClick={onClose} className="btn-ghost p-2"><X className="w-5 h-5" /></button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Product Name *</label>
                <input value={form.name} onChange={set('name')} className="input" required placeholder="e.g. Dell Latitude 5540" />
              </div>
              <div>
                <label className="label">Brand *</label>
                <input value={form.brand} onChange={set('brand')} className="input" required placeholder="Dell, HP, Samsung..." />
              </div>
              <div>
                <label className="label">Model *</label>
                <input value={form.model} onChange={set('model')} className="input" required placeholder="Latitude 5540" />
              </div>
              <div>
                <label className="label">Category *</label>
                <select value={form.category} onChange={set('category')} className="input bg-white">
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{CATEGORY_ICONS[c]} {CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">SKU *</label>
                <input value={form.sku} onChange={set('sku')} className="input font-mono" required placeholder="DELL-LAT-5540-I5" />
              </div>
              <div className="col-span-2">
                <label className="label">Description *</label>
                <textarea value={form.description} onChange={set('description')} rows={2} className="input resize-none" required />
              </div>

              {/* Pricing */}
              <div>
                <label className="label">Unit Price (KES) *</label>
                <input type="number" value={form.priceUnit} onChange={set('priceUnit')} className="input font-mono" required min={0} placeholder="185000" />
              </div>
              <div>
                <label className="label flex items-center gap-1">
                  <Tag className="w-3 h-3 text-accent-green" /> Bulk Price (KES) *
                </label>
                <input type="number" value={form.priceBulk} onChange={set('priceBulk')} className="input font-mono" required min={0} placeholder="172000" />
              </div>
              <div>
                <label className="label">Bulk Min Quantity *</label>
                <input type="number" value={form.bulkMinQty} onChange={set('bulkMinQty')} className="input font-mono" required min={1} />
              </div>
              <div>
                <label className="label">Stock Quantity *</label>
                <input type="number" value={form.stockQty} onChange={set('stockQty')} className="input font-mono" required min={0} />
              </div>

              {isEdit && (
                <div className="col-span-2">
                  <label className="label">Stock Change Reason</label>
                  <input value={stockReason} onChange={(e) => setStockReason(e.target.value)} className="input" placeholder="e.g. New shipment received, 50 units" />
                </div>
              )}

              <div className="col-span-2">
                <label className="label">Specs (JSON)</label>
                <textarea
                  value={form.specs}
                  onChange={set('specs')}
                  rows={4}
                  className={clsx('input resize-none font-mono text-xs', specsError && 'border-red-500')}
                  placeholder='{"processor":"Intel Core i5","ram":"16GB","storage":"512GB SSD"}'
                />
                {specsError && <p className="text-red-600 text-xs mt-1 font-medium">{specsError}</p>}
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isFeatured} onChange={set('isFeatured')} className="w-4 h-4 accent-primary-500 rounded" />
                  <span className="text-sm text-dark-700 font-medium">Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="w-4 h-4 accent-primary-500 rounded" />
                  <span className="text-sm text-dark-700 font-medium">Active</span>
                </label>
              </div>
            </div>

          <div className="flex gap-3 pt-2 border-t border-navy-700">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {mutation.isPending ? <div className="w-4 h-4 border-2 border-navy-900/30 border-t-navy-900 rounded-full animate-spin" /> : <><Save className="w-4 h-4" />{isEdit ? 'Save Changes' : 'Create Product'}</>}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export function AdminProducts() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | ''>('');
  const [modalProduct, setModalProduct] = useState<Product | undefined | null>(null); // null = closed, undefined = new

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', { search, category: categoryFilter }],
    queryFn: () => productsApi.list({
      search: search || undefined,
      category: categoryFilter || undefined,
      limit: 50,
    }).then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success('Product deactivated');
    },
  });

  const products = data?.products ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Products & Stock</h1>
          <p className="text-slate-500 text-sm mt-1">{data?.pagination.total ?? 0} products</p>
        </div>
        <button onClick={() => setModalProduct(undefined)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-500" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..." className="input pl-10"
          />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as any)} className="input w-full sm:w-48 bg-navy-800">
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{CATEGORY_ICONS[c]} {CATEGORY_LABELS[c]}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy-700 bg-navy-800/50">
                <th className="text-left px-4 py-3 label">Product</th>
                <th className="text-left px-4 py-3 label hidden md:table-cell">SKU</th>
                <th className="text-right px-4 py-3 label">Unit Price</th>
                <th className="text-right px-4 py-3 label hidden sm:table-cell">Bulk Price</th>
                <th className="text-center px-4 py-3 label">Stock</th>
                <th className="text-center px-4 py-3 label">Status</th>
                <th className="text-right px-4 py-3 label">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {[1,2,3,4,5,6,7].map(j => <td key={j} className="px-4 py-3"><div className="h-4 bg-navy-700 rounded animate-pulse" /></td>)}
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-600">No products found</td></tr>
              ) : (
                products.map((product) => {
                  const st = stockStatus(product.stockQty);
                  return (
                    <tr key={product.id} className="hover:bg-navy-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{CATEGORY_ICONS[product.category]}</span>
                          <div>
                            <p className="text-slate-200 font-medium">{product.name}</p>
                            <p className="text-slate-600 text-xs">{product.brand}</p>
                          </div>
                          {product.isFeatured && <span className="badge-cyan text-xs hidden lg:inline-flex">Featured</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400 text-xs hidden md:table-cell">{product.sku}</td>
                      <td className="px-4 py-3 text-right price-tag text-sm">{formatKES(product.priceUnit)}</td>
                      <td className="px-4 py-3 text-right text-green-400 font-mono text-sm hidden sm:table-cell">{formatKES(product.priceBulk)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={clsx('font-mono font-bold', st.color)}>{product.stockQty}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={product.isActive ? 'badge-green' : 'badge-red'}>
                          {product.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setModalProduct(product)}
                            className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Deactivate "${product.name}"?`)) deleteMutation.mutate(product.id);
                            }}
                            className="w-8 h-8 flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {modalProduct !== null && (
          <ProductModal product={modalProduct} onClose={() => setModalProduct(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
