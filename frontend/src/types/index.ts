export type Category = 'LAPTOP' | 'DESKTOP' | 'WORKSTATION' | 'TELEVISION' | 'PHONE' | 'TABLET';
export type UserRole = 'ADMIN' | 'BUYER';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'MPESA' | 'BANK_TRANSFER' | 'BITCOIN' | 'PENDING';
export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  company?: string;
  role: UserRole;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: Category;
  description: string;
  specs: Record<string, string>;
  imageUrl?: string;
  images: string[];
  priceUnit: number;
  priceBulk: number;
  bulkMinQty: number;
  stockQty: number;
  reservedQty: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
}

export interface OrderItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerCompany?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  mpesaRef?: string;
  bankRef?: string;
  bitcoinTxHash?: string;
  notes?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  stats: {
    totalProducts: number;
    totalOrders: number;
    pendingOrders: number;
    totalUsers: number;
    monthlyRevenue: number;
  };
  recentOrders: Order[];
  lowStockProducts: Product[];
}

export interface ProductFilters {
  category?: Category;
  search?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface CategoryStat {
  category: Category;
  _count: { id: number };
  _sum: { stockQty: number | null };
  _min: { priceUnit: number | null };
}

export interface PaginatedProducts {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const CATEGORY_LABELS: Record<Category, string> = {
  LAPTOP: 'Laptops',
  DESKTOP: 'Desktops',
  WORKSTATION: 'Workstations',
  TELEVISION: 'Televisions',
  PHONE: 'Phones',
  TABLET: 'Tablets',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  LAPTOP: '💻',
  DESKTOP: '🖥️',
  WORKSTATION: '⚙️',
  TELEVISION: '📺',
  PHONE: '📱',
  TABLET: '🗂️',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  MPESA: 'M-Pesa',
  BANK_TRANSFER: 'Bank Transfer',
  BITCOIN: 'Bitcoin',
  PENDING: 'Select Payment',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: 'badge-orange',
  CONFIRMED: 'badge-blue',
  PROCESSING: 'badge-purple',
  SHIPPED: 'badge-blue',
  DELIVERED: 'badge-green',
  CANCELLED: 'badge-red',
};
