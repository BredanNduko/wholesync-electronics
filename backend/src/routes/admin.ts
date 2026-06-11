import { Router, Response } from 'express';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);

// GET /api/admin/dashboard
adminRouter.get('/dashboard', async (req: AuthRequest, res: Response) => {
  try {
    const [totalProducts, totalOrders, pendingOrders, totalUsers, recentOrders, lowStockProducts] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { product: true } } },
      }),
      prisma.product.findMany({
        where: { isActive: true, stockQty: { lte: 10 } },
        orderBy: { stockQty: 'asc' },
        take: 10,
      }),
    ]);

    // Revenue this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const monthlyOrders = await prisma.order.findMany({
      where: { createdAt: { gte: startOfMonth }, paymentStatus: 'PAID' },
      select: { total: true },
    });
    const monthlyRevenue = monthlyOrders.reduce((sum: number, o: { total: any }) => sum + Number(o.total), 0);

    res.json({
      stats: { totalProducts, totalOrders, pendingOrders, totalUsers, monthlyRevenue },
      recentOrders,
      lowStockProducts,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// GET /api/admin/orders - all orders
adminRouter.get('/orders', async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    const where: any = {};
    if (status) where.status = status;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { product: true } }, user: { select: { name: true, email: true, company: true } } },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({ orders, pagination: { page: pageNum, limit: limitNum, total } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/admin/users
adminRouter.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: 'BUYER' },
      select: { id: true, email: true, name: true, phone: true, company: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/admin/stock-audit
adminRouter.get('/stock-audit', async (req: AuthRequest, res: Response) => {
  try {
    const audits = await prisma.stockAudit.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json(audits);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stock audit' });
  }
});
