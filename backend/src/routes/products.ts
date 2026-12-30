import { Router, Request, Response, NextFunction } from 'express';
import { Category, Prisma } from '@prisma/client';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { HttpError, toInt } from '../lib/http';

export const productsRouter = Router();

const SORTABLE = ['createdAt', 'priceUnit', 'stockQty', 'name'] as const;
const isCategory = (v: unknown): v is Category => typeof v === 'string' && v in Category;

/** Keeps only the fields an admin may set, and checks each one. */
function readProduct(body: Record<string, unknown>): Partial<Prisma.ProductUncheckedCreateInput> {
  const out: Partial<Prisma.ProductUncheckedCreateInput> = {};

  for (const key of ['name', 'brand', 'model', 'description', 'sku'] as const) {
    if (body[key] === undefined) continue;
    const value = typeof body[key] === 'string' ? (body[key] as string).trim() : '';
    if (!value) throw new HttpError(400, `${key} is required`);
    out[key] = value;
  }
  for (const key of ['priceUnit', 'priceBulk'] as const) {
    if (body[key] === undefined) continue;
    const value = Number(body[key]);
    if (!Number.isFinite(value) || value < 0) throw new HttpError(400, 'Prices must be zero or more');
    out[key] = value;
  }
  for (const [key, min] of [['bulkMinQty', 1], ['stockQty', 0]] as const) {
    if (body[key] === undefined) continue;
    const value = Number(body[key]);
    if (!Number.isInteger(value) || value < min) throw new HttpError(400, `${key} must be a whole number of ${min} or more`);
    out[key] = value;
  }
  for (const key of ['isActive', 'isFeatured'] as const) {
    if (body[key] !== undefined) out[key] = body[key] === true;
  }
  if (body.category !== undefined) {
    if (!isCategory(body.category)) throw new HttpError(400, 'Unknown category');
    out.category = body.category;
  }
  if (body.specs !== undefined) {
    if (typeof body.specs !== 'object' || body.specs === null || Array.isArray(body.specs)) {
      throw new HttpError(400, 'Specs must be a list of names and values');
    }
    out.specs = body.specs as Prisma.InputJsonObject;
  }
  if (body.imageUrl !== undefined) out.imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl : null;
  return out;
}

// GET /api/products - public listing with filters
productsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { category, search, featured } = req.query;
    const page = toInt(req.query.page, 1, 1, 10_000);
    const limit = toInt(req.query.limit, 20, 1, 50);
    const sortBy = SORTABLE.find((s) => s === req.query.sortBy) ?? 'createdAt';
    const order = req.query.order === 'asc' ? 'asc' : 'desc';

    const where: Prisma.ProductWhereInput = { isActive: true };
    if (isCategory(category)) where.category = category;
    if (featured === 'true') where.isFeatured = true;
    if (typeof search === 'string' && search.trim()) {
      const contains = { contains: search.trim(), mode: 'insensitive' as const };
      where.OR = [{ name: contains }, { brand: contains }, { model: contains }, { description: contains }];
    }

    const [products, total] = await Promise.all([
      // The id keeps the order steady between pages when values are equal.
      prisma.product.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: [{ [sortBy]: order }, { id: 'asc' }] }),
      prisma.product.count({ where }),
    ]);
    res.json({ products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/stats - counts per category for the landing page
productsRouter.get('/stats', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(
      await prisma.product.groupBy({
        by: ['category'],
        where: { isActive: true },
        _count: { id: true },
        _sum: { stockQty: true },
        _min: { priceUnit: true },
      })
    );
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id
productsRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product || !product.isActive) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    next(err);
  }
});

const isDuplicate = (err: unknown) => (err as { code?: string }).code === 'P2002';

// POST /api/products - admin only
productsRouter.post('/', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = readProduct(req.body);
    for (const key of ['name', 'brand', 'model', 'description', 'sku', 'category', 'priceUnit', 'priceBulk'] as const) {
      if (data[key] === undefined) throw new HttpError(400, `${key} is required`);
    }
    const product = await prisma.product.create({ data: { specs: {}, ...data } as Prisma.ProductUncheckedCreateInput });
    res.status(201).json(product);
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ error: 'SKU already exists' });
    next(err);
  }
});

// PATCH /api/products/:id - admin only
productsRouter.patch('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = readProduct(req.body);
    const reason = typeof req.body.stockReason === 'string' ? req.body.stockReason.trim().slice(0, 300) : '';

    const product = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM products WHERE id = ${req.params.id} FOR UPDATE`;
      const existing = await tx.product.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new HttpError(404, 'Product not found');

      if (data.stockQty !== undefined && data.stockQty !== existing.stockQty) {
        await tx.stockAudit.create({
          data: {
            productId: existing.id,
            previousQty: existing.stockQty,
            newQty: data.stockQty,
            reason: reason || 'Manual adjustment',
            adminId: req.user!.id,
          },
        });
      }
      return tx.product.update({ where: { id: existing.id }, data });
    });
    res.json(product);
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json({ error: 'SKU already exists' });
    next(err);
  }
});

// DELETE /api/products/:id - hides the product, admin only
productsRouter.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { count } = await prisma.product.updateMany({ where: { id: req.params.id }, data: { isActive: false } });
    if (count === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    next(err);
  }
});
