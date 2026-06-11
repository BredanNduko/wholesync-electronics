import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, SlidersHorizontal, RefreshCw } from 'lucide-react';
import { productsApi } from '../../utils/api';
import { ProductCard } from '../../components/buyer/ProductCard';
import type { Category } from '../../types';
import { CATEGORY_LABELS, CATEGORY_ICONS } from '../../types';
import clsx from 'clsx';

const CATEGORIES: { value: Category | ''; label: string; icon: string }[] = [
  { value: '', label: 'All', icon: '🔋' },
  { value: 'LAPTOP', label: 'Laptops', icon: CATEGORY_ICONS['LAPTOP'] },
  { value: 'DESKTOP', label: 'Desktops', icon: CATEGORY_ICONS['DESKTOP'] },
  { value: 'WORKSTATION', label: 'Workstations', icon: CATEGORY_ICONS['WORKSTATION'] },
  { value: 'TELEVISION', label: 'TVs', icon: CATEGORY_ICONS['TELEVISION'] },
  { value: 'PHONE', label: 'Phones', icon: CATEGORY_ICONS['PHONE'] },
  { value: 'TABLET', label: 'Tablets', icon: CATEGORY_ICONS['TABLET'] },
];

export function BuyerStorefront() {
  const [category, setCategory] = useState<Category | ''>('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['products', { category, search, sortBy, sortOrder, page }],
    queryFn: () =>
      productsApi
        .list({ category: category || undefined, search: search || undefined, sortBy, order: sortOrder, page, limit: 12 })
        .then((r) => r.data),
    staleTime: 30_000,
  });

  const products = data?.products ?? [];
  const pagination = data?.pagination;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-slate-100">Wholesale Catalogue</h1>
        <p className="text-slate-500 text-sm mt-1">
          {pagination ? `${pagination.total} products available` : 'Loading...'}
        </p>
      </div>

      {/* Search + Sort row */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search products, brands, models..."
            className="input pl-10"
          />
        </div>
        <select
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [sb, so] = e.target.value.split('-');
            setSortBy(sb);
            setSortOrder(so as 'asc' | 'desc');
          }}
          className="input w-full sm:w-48 bg-navy-800"
        >
          <option value="createdAt-desc">Newest First</option>
          <option value="priceUnit-asc">Price: Low to High</option>
          <option value="priceUnit-desc">Price: High to Low</option>
          <option value="stockQty-desc">Most In Stock</option>
          <option value="name-asc">Name A-Z</option>
        </select>
        <button
          onClick={() => refetch()}
          className={clsx('btn-secondary px-4', isFetching && 'opacity-50')}
          disabled={isFetching}
        >
          <RefreshCw className={clsx('w-4 h-4', isFetching && 'animate-spin')} />
        </button>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-thin">
        {CATEGORIES.map(({ value, label, icon }) => (
          <button
            key={value}
            onClick={() => { setCategory(value); setPage(1); }}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0',
              category === value
                ? 'bg-cyan-500/10 border border-cyan-500/40 text-cyan-400'
                : 'bg-navy-700 border border-navy-600 text-slate-400 hover:text-slate-200 hover:border-navy-500'
            )}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* Products grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card animate-pulse h-96" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-slate-500 text-lg">No products found</p>
          <p className="text-slate-600 text-sm mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <div className="flex gap-1">
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={clsx(
                  'w-9 h-9 rounded-lg text-sm font-mono transition-all',
                   p === page ? 'bg-primary-500 text-white font-bold' : 'bg-dark-200 text-dark-400 hover:bg-dark-300'
                )}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
            disabled={page === pagination.pages}
            className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
