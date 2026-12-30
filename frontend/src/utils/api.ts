import axios from 'axios';
import type { Product, PaginatedProducts, ProductFilters, Cart, Order, DashboardStats, User, CategoryStat } from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// The demo build answers requests in the browser, so it needs no server or database.
if (__DEMO__) api.defaults.adapter = async (config) => (await import('../demo/server')).demoAdapter(config);

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ws_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// When a session has expired, sign out so the app returns to the sign-in page.
// A wrong password is also a 401, but that error belongs on the form.
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler: () => void) => { onSessionExpired = handler; };

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isSignIn = /^\/auth\/(login|register)/.test(error.config?.url ?? '');
    if (error.response?.status === 401 && !isSignIn) onSessionExpired();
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
  stats: () => api.get<CategoryStat[]>('/products/stats'),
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
