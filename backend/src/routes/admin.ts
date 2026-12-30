import { Router, Response, NextFunction } from 'express';
import { OrderStatus } from '@prisma/client';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { toInt } from '../lib/http';

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);

// GET /api/admin/dashboard
adminRouter.get('/dashboard', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [totalProducts, totalOrders, pendingOrders, totalUsers, recentOrders, lowStockProducts, revenue] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.order.findMany({ take: 10, orderBy: { createdAt: 'desc' }, include: { items: { include: { product: true } } } }),
      prisma.product.findMany({ where: { isActive: true, stockQty: { lte: 10 } }, orderBy: { stockQty: 'asc' }, take: 10 }),
      prisma.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: startOfMonth }, paymentStatus: 'PAID' } }),
    ]);

    res.json({
      stats: { totalProducts, totalOrders, pendingOrders, totalUsers, monthlyRevenue: Number(revenue._sum.total ?? 0) },
      recentOrders,
      lowStockProducts,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders - all orders
adminRouter.get('/orders', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = toInt(req.query.page, 1, 1, 10_000);
    const limit = toInt(req.query.limit, 20, 1, 100);
    const status = Object.values(OrderStatus).find((s) => s === req.query.status);
    const where = status ? { status } : {};

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { product: true } }, user: { select: { name: true, email: true, company: true } } },
      }),
      prisma.order.count({ where }),
    ]);
    res.json({ orders, pagination: { page, limit, total } });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
adminRouter.get('/users', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    res.json(
      await prisma.user.findMany({
        where: { role: 'BUYER' },
        select: { id: true, email: true, name: true, phone: true, company: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      })
    );
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stock-audit
adminRouter.get('/stock-audit', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    res.json(await prisma.stockAudit.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }));
  } catch (err) {
    next(err);
  }
});
