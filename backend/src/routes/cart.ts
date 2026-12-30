import { Router, Response, NextFunction } from 'express';
import { prisma } from '../db/client';
import { authenticate, AuthRequest } from '../middleware/auth';

export const cartRouter = Router();
cartRouter.use(authenticate);

// GET /api/cart
cartRouter.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const include = { items: { include: { product: true }, orderBy: { id: 'asc' as const } } };
    const cart =
      (await prisma.cart.findFirst({ where: { userId: req.user!.id }, include })) ??
      (await prisma.cart.create({ data: { userId: req.user!.id }, include }));
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

// POST /api/cart/items - sets the quantity of a product
cartRouter.post('/items', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { productId, quantity } = req.body;
    if (typeof productId !== 'string' || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: 'Choose a product and a whole number of units' });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) return res.status(404).json({ error: 'Product not found' });
    if (quantity > product.stockQty) {
      return res.status(400).json({ error: `Only ${product.stockQty} units available` });
    }

    const cart =
      (await prisma.cart.findFirst({ where: { userId: req.user!.id } })) ??
      (await prisma.cart.create({ data: { userId: req.user!.id } }));

    const item = await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity },
      create: { cartId: cart.id, productId, quantity },
      include: { product: true },
    });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/cart/items/:productId
cartRouter.delete('/items/:productId', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.cartItem.deleteMany({
      where: { cart: { userId: req.user!.id }, productId: req.params.productId },
    });
    res.json({ message: 'Item removed' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/cart
cartRouter.delete('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: req.user!.id } } });
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
});
