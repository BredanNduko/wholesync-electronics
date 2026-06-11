import { Router, Request, Response } from 'express';
import { prisma } from '../db/client';
import { authenticate, AuthRequest } from '../middleware/auth';

export const cartRouter = Router();

// GET /api/cart
cartRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    let cart = await prisma.cart.findFirst({
      where: { userId: req.user!.id },
      include: { items: { include: { product: true } } },
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user!.id },
        include: { items: { include: { product: true } } },
      });
    }
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// POST /api/cart/items
cartRouter.post('/items', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { productId, quantity } = req.body;
    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({ error: 'productId and quantity required' });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) return res.status(404).json({ error: 'Product not found' });

    const available = product.stockQty - product.reservedQty;
    if (quantity > available) {
      return res.status(400).json({ error: `Only ${available} units available` });
    }

    let cart = await prisma.cart.findFirst({ where: { userId: req.user!.id } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: req.user!.id } });

    const cartItem = await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity },
      create: { cartId: cart.id, productId, quantity },
      include: { product: true },
    });

    res.json(cartItem);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// DELETE /api/cart/items/:productId
cartRouter.delete('/items/:productId', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const cart = await prisma.cart.findFirst({ where: { userId: req.user!.id } });
    if (!cart) return res.status(404).json({ error: 'Cart not found' });

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId: req.params.productId },
    });
    res.json({ message: 'Item removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// DELETE /api/cart
cartRouter.delete('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const cart = await prisma.cart.findFirst({ where: { userId: req.user!.id } });
    if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});
