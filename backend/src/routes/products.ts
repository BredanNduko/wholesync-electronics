import { Router, Request, Response } from 'express';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

type Category = 'LAPTOP' | 'DESKTOP' | 'WORKSTATION' | 'TELEVISION' | 'PHONE' | 'TABLET';

export const productsRouter = Router();

// GET /api/products - public listing with filters
productsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { category, search, featured, page = '1', limit = '20', sortBy = 'createdAt', order = 'desc' } = req.query;

    const where: any = { isActive: true };
    if (category) where.category = category as Category;
    if (featured === 'true') where.isFeatured = true;
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { brand: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(50, parseInt(limit as string));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { [sortBy as string]: order },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      products,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/stats - public stats for ticker
productsRouter.get('/stats', async (req: Request, res: Response) => {
  try {
    const stats = await prisma.product.groupBy({
      by: ['category'],
      where: { isActive: true },
      _count: { id: true },
      _sum: { stockQty: true },
    });
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/products/:id
productsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product || !product.isActive) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products - admin only
productsRouter.post('/', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const product = await prisma.product.create({ data: req.body });
    res.status(201).json(product);
  } catch (err: any) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'SKU already exists' });
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PATCH /api/products/:id - admin only
productsRouter.patch('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { stockQty, ...rest } = req.body;
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Product not found' });

    // Audit stock changes
    if (stockQty !== undefined && stockQty !== existing.stockQty) {
      await prisma.stockAudit.create({
        data: {
          productId: req.params.id,
          previousQty: existing.stockQty,
          newQty: stockQty,
          reason: req.body.stockReason || 'Manual adjustment',
          adminId: req.user!.id,
        },
      });
    }

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: { ...rest, ...(stockQty !== undefined && { stockQty }) },
    });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id - soft delete, admin only
productsRouter.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});
