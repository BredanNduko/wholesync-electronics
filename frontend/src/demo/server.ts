// A small copy of the API that runs in the browser and keeps its data in
// localStorage. Only the demo build loads it. The rules match backend/src/routes.
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import type { Order, OrderStatus, Product, User } from '../types';
import seedProducts from './products.json';
import { DEMO_KEY } from './storage';

type CartLine = { productId: string; quantity: number };
interface Db {
  products: Product[];
  users: User[];
  carts: Record<string, CartLine[]>;
  orders: (Order & { userId: string })[];
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const id = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

function createDb(): Db {
  const products = seedProducts.map((p, i) => ({
    images: [],
    reservedQty: 0,
    isActive: true,
    isFeatured: false,
    ...p,
    id: `p${i + 1}`,
    createdAt: daysAgo(30 - i),
  })) as unknown as Product[];

  const users: User[] = [
    { id: 'admin', email: 'admin@demo.wholesync', name: 'Demo Admin', role: 'ADMIN' },
    { id: 'buyer', email: 'buyer@demo.wholesync', name: 'Demo Buyer', role: 'BUYER', phone: '+254 700 000 000', company: 'Sample Traders' },
  ];

  const db: Db = { products, users, carts: {}, orders: [] };
  const sample = (days: number, lines: [string, number][], status: OrderStatus, paid: boolean) => {
    const order = buildOrder(db, users[1], lines.map(([sku, quantity]) => ({
      productId: products.find((p) => p.sku === sku)!.id,
      quantity,
    })), {});
    Object.assign(order, { status, paymentStatus: paid ? 'PAID' : 'UNPAID', createdAt: daysAgo(days), updatedAt: daysAgo(days) });
    db.orders.unshift(order);
  };
  sample(6, [['TEC-C20PRO-256', 40], ['SAM-A54-5G-256', 20]], 'DELIVERED', true);
  sample(2, [['DELL-LAT-5540-I5', 12]], 'PROCESSING', true);
  sample(0, [['SAM-BE55C-4K', 4]], 'PENDING', false);
  return db;
}

function buildOrder(db: Db, user: User, lines: CartLine[], body: Partial<Order>): Order & { userId: string } {
  const items = lines.map(({ productId, quantity }) => {
    const product = db.products.find((p) => p.id === productId)!;
    const unitPrice = quantity >= product.bulkMinQty ? product.priceBulk : product.priceUnit;
    return { id: id(), productId, product: { ...product }, quantity, unitPrice, totalPrice: unitPrice * quantity };
  });
  const total = items.reduce((sum, i) => sum + i.totalPrice, 0);
  const now = new Date().toISOString();
  return {
    id: id(),
    userId: user.id,
    orderNumber: `WS-${now.slice(0, 10).replace(/-/g, '')}-${id().slice(0, 6).toUpperCase()}`,
    buyerName: body.buyerName || user.name,
    buyerEmail: body.buyerEmail || user.email,
    buyerPhone: body.buyerPhone || user.phone || '',
    buyerCompany: body.buyerCompany || user.company,
    items,
    subtotal: total,
    discountAmount: 0,
    total,
    status: 'PENDING',
    paymentMethod: body.paymentMethod ?? 'MPESA',
    paymentStatus: 'UNPAID',
    notes: body.notes,
    createdAt: now,
    updatedAt: now,
  };
}

function load(): Db {
  try {
    const saved = localStorage.getItem(DEMO_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // Fall through and start with fresh data.
  }
  return createDb();
}

function takeStock(db: Db, lines: CartLine[]) {
  for (const { productId, quantity } of lines) {
    const product = db.products.find((p) => p.id === productId);
    if (!product?.isActive) throw new ApiError(409, 'One of the products is no longer for sale.');
    if (product.stockQty < quantity) {
      throw new ApiError(409, `Only ${product.stockQty} units of ${product.name} are left. Lower the quantity and try again.`);
    }
  }
  for (const { productId, quantity } of lines) db.products.find((p) => p.id === productId)!.stockQty -= quantity;
}

function handle(db: Db, method: string, path: string, query: Record<string, any>, body: any, userId: string | undefined): unknown {
  const user = db.users.find((u) => u.id === userId);
  const signedIn = () => {
    if (!user) throw new ApiError(401, 'Authentication required');
    return user;
  };
  const admin = () => {
    if (signedIn().role !== 'ADMIN') throw new ApiError(403, 'Admin access required');
  };
  const [resource, a, b] = path.split('/').filter(Boolean);
  const route = `${method} ${resource}${a ? '/' + a : ''}`;

  if (route === 'POST auth/login') {
    const found = db.users.find((u) => u.email === String(body.email).trim().toLowerCase());
    if (!found) throw new ApiError(401, 'No demo account uses that email. Create one, or pick a role below.');
    return { token: found.id, user: found };
  }
  if (route === 'POST auth/register') {
    const email = String(body.email).trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw new ApiError(409, 'Email already registered');
    const created: User = { id: id(), email, name: body.name, phone: body.phone, company: body.company, role: 'BUYER' };
    db.users.push(created);
    return { token: created.id, user: created };
  }

  if (resource === 'products') {
    const active = db.products.filter((p) => p.isActive);
    if (route === 'GET products/stats') {
      return [...new Set(active.map((p) => p.category))].map((category) => {
        const own = active.filter((p) => p.category === category);
        return {
          category,
          _count: { id: own.length },
          _sum: { stockQty: own.reduce((sum, p) => sum + p.stockQty, 0) },
          _min: { priceUnit: Math.min(...own.map((p) => p.priceUnit)) },
        };
      });
    }
    if (route === 'GET products') {
      const search = String(query.search ?? '').toLowerCase();
      const page = Number(query.page) || 1;
      const limit = Number(query.limit) || 20;
      const key = (query.sortBy || 'createdAt') as 'createdAt' | 'priceUnit' | 'stockQty' | 'name';
      const direction = query.order === 'asc' ? 1 : -1;
      const found = active
        .filter((p) => !query.category || p.category === query.category)
        .filter((p) => !query.featured || p.isFeatured)
        .filter((p) => `${p.name} ${p.brand} ${p.model} ${p.description}`.toLowerCase().includes(search))
        .sort((x, y) => (x[key] < y[key] ? -direction : x[key] > y[key] ? direction : 0));
      return {
        products: found.slice((page - 1) * limit, page * limit),
        pagination: { page, limit, total: found.length, pages: Math.ceil(found.length / limit) },
      };
    }
    admin();
    const { stockReason: _reason, ...data } = body ?? {};
    if (data.sku && db.products.some((p) => p.sku === data.sku && p.id !== a)) throw new ApiError(409, 'SKU already exists');
    if (method === 'POST') {
      const created = { images: [], reservedQty: 0, ...data, id: id(), createdAt: new Date().toISOString() } as Product;
      db.products.push(created);
      return created;
    }
    const product = db.products.find((p) => p.id === a);
    if (!product) throw new ApiError(404, 'Product not found');
    return Object.assign(product, method === 'DELETE' ? { isActive: false } : data);
  }

  if (resource === 'cart') {
    const lines = (db.carts[signedIn().id] ??= []);
    if (method === 'GET') {
      return { id: 'cart', items: lines.map((l) => ({ id: l.productId, ...l, product: db.products.find((p) => p.id === l.productId) })) };
    }
    if (method === 'DELETE') {
      db.carts[user!.id] = b ? lines.filter((l) => l.productId !== b) : [];
      return { message: 'Done' };
    }
    const product = db.products.find((p) => p.id === body.productId && p.isActive);
    if (!product) throw new ApiError(404, 'Product not found');
    if (body.quantity > product.stockQty) throw new ApiError(400, `Only ${product.stockQty} units available`);
    const line = lines.find((l) => l.productId === product.id);
    if (line) line.quantity = body.quantity;
    else lines.push({ productId: product.id, quantity: body.quantity });
    return { message: 'Done' };
  }

  if (resource === 'orders') {
    signedIn();
    if (method === 'POST') {
      const lines = db.carts[user!.id] ?? [];
      if (lines.length === 0) throw new ApiError(400, 'Cart is empty');
      takeStock(db, lines);
      const order = buildOrder(db, user!, lines, body);
      db.orders.unshift(order);
      db.carts[user!.id] = [];
      return order;
    }
    if (method === 'GET') return db.orders.filter((o) => o.userId === user!.id).map((o) => ({ ...o, adminNotes: undefined }));
    admin();
    const order = db.orders.find((o) => o.id === a);
    if (!order) throw new ApiError(404, 'Order not found');
    if (body.status === 'CANCELLED' && order.status !== 'CANCELLED') {
      for (const item of order.items) db.products.find((p) => p.id === item.productId)!.stockQty += item.quantity;
    } else if (order.status === 'CANCELLED' && body.status && body.status !== 'CANCELLED') {
      takeStock(db, order.items);
    }
    return Object.assign(order, body, { updatedAt: new Date().toISOString() });
  }

  if (resource === 'admin') {
    admin();
    if (a === 'orders') {
      const page = Number(query.page) || 1;
      const found = db.orders.filter((o) => !query.status || o.status === query.status);
      return { orders: found.slice((page - 1) * 20, page * 20), pagination: { page, limit: 20, total: found.length } };
    }
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const active = db.products.filter((p) => p.isActive);
    return {
      stats: {
        totalProducts: active.length,
        totalOrders: db.orders.length,
        pendingOrders: db.orders.filter((o) => o.status === 'PENDING').length,
        totalUsers: db.users.filter((u) => u.role === 'BUYER').length,
        monthlyRevenue: db.orders
          .filter((o) => o.paymentStatus === 'PAID' && o.createdAt >= startOfMonth)
          .reduce((sum, o) => sum + o.total, 0),
      },
      recentOrders: db.orders.slice(0, 10),
      lowStockProducts: active.filter((p) => p.stockQty <= 10).sort((x, y) => x.stockQty - y.stockQty),
    };
  }

  throw new ApiError(404, 'Not found');
}

export async function demoAdapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  await new Promise((resolve) => setTimeout(resolve, 150)); // long enough to see loading states

  const respond = (status: number, data: unknown): AxiosResponse => ({
    status,
    statusText: '',
    headers: {},
    config,
    data: structuredClone(data),
  });

  try {
    const db = load();
    const token = String(config.headers.Authorization ?? '').replace('Bearer ', '') || undefined;
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    const data = handle(db, config.method!.toUpperCase(), config.url!, config.params ?? {}, body, token);
    localStorage.setItem(DEMO_KEY, JSON.stringify(db));
    return respond(200, data);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    throw new AxiosError(err.message, 'ERR_BAD_REQUEST', config, null, respond(err.status, { error: err.message }));
  }
}
