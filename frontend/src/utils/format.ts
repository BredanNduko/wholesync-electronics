export function formatKES(amount: number): string {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-KE').format(n);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calcCartTotal(items: Array<{ product: { priceUnit: number; priceBulk: number; bulkMinQty: number }; quantity: number }>): number {
  return items.reduce((sum, item) => {
    const isBulk = item.quantity >= item.product.bulkMinQty;
    const price = isBulk ? item.product.priceBulk : item.product.priceUnit;
    return sum + price * item.quantity;
  }, 0);
}

export function getAvailableStock(product: { stockQty: number; reservedQty: number }): number {
  return Math.max(0, product.stockQty - product.reservedQty);
}

export function stockStatus(qty: number): { label: string; color: string; bgColor: string } {
  if (qty === 0) return { label: 'Out of Stock', color: 'text-red-600', bgColor: 'bg-red-100 text-red-700' };
  if (qty <= 5) return { label: 'Critical Stock', color: 'text-red-600', bgColor: 'bg-red-100 text-red-700' };
  if (qty <= 15) return { label: 'Low Stock', color: 'text-accent-orange', bgColor: 'bg-orange-100 text-orange-700' };
  return { label: 'In Stock', color: 'text-accent-green', bgColor: 'bg-green-100 text-green-700' };
}

export function truncate(str: string, len: number): string {
  return str.length > len ? str.slice(0, len) + '...' : str;
}
