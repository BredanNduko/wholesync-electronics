import axios from 'axios';
import type { Product, PaginatedProducts, ProductFilters, Cart, Order, DashboardStats, User } from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ws_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ws_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// --- Auth ---
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: User }>('/auth/login', { email, password }),
  register: (data: { email: string; password: string; name: string; phone?: string; company?: string }) =>
    api.post<{ token: string; user: User }>('/auth/register', data),
  me: () => api.get<User>('/auth/me'),
};

// --- Products ---
export const productsApi = {
  list: (filters: ProductFilters = {}) =>
    api.get<PaginatedProducts>('/products', { params: filters }),
  get: (id: string) => api.get<Product>(`/products/${id}`),
  stats: () => api.get('/products/stats'),
  create: (data: Partial<Product>) => api.post<Product>('/products', data),
  update: (id: string, data: Partial<Product> & { stockReason?: string }) =>
    api.patch<Product>(`/products/${id}`, data),
  delete: (id: string) => api.delete(`/products/${id}`),
};

// --- Cart ---
export const cartApi = {
  get: () => api.get<Cart>('/cart'),
  addItem: (productId: string, quantity: number) =>
    api.post('/cart/items', { productId, quantity }),
  removeItem: (productId: string) => api.delete(`/cart/items/${productId}`),
  clear: () => api.delete('/cart'),
};

// --- Orders ---
export const ordersApi = {
  create: (data: {
    paymentMethod: string;
    notes?: string;
    buyerName: string;
    buyerEmail: string;
    buyerPhone: string;
    buyerCompany?: string;
  }) => api.post<Order>('/orders', data),
  list: () => api.get<Order[]>('/orders'),
  get: (id: string) => api.get<Order>(`/orders/${id}`),
  updateStatus: (id: string, data: Partial<Order>) =>
    api.patch<Order>(`/orders/${id}/status`, data),
};

// --- Admin ---
export const adminApi = {
  dashboard: () => api.get<DashboardStats>('/admin/dashboard'),
  orders: (params?: { status?: string; page?: number }) =>
    api.get('/admin/orders', { params }),
  users: () => api.get<User[]>('/admin/users'),
};

export default api;
