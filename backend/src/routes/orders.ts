import { Router, Request, Response } from 'express';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

export const ordersRouter = Router();

function generateOrderNumber(): string {
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `WS-${ymd}-${rand}`;
}

// POST /api/orders - checkout
ordersRouter.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { paymentMethod, notes, buyerName, buyerEmail, buyerPhone, buyerCompany } = req.body;

    const cart = await prisma.cart.findFirst({
      where: { userId: req.user!.id },
      include: { items: { include: { product: true } } },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = cart.items.map((item: any) => {
      const isBulk = item.quantity >= item.product.bulkMinQty;
      const unitPrice = isBulk ? Number(item.product.priceBulk) : Number(item.product.priceUnit);
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
      };
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId: req.user!.id,
        buyerName: buyerName || req.user!.email,
        buyerEmail: buyerEmail || req.user!.email,
        buyerPhone: buyerPhone || '',
        buyerCompany,
        subtotal,
        total: subtotal,
        paymentMethod: paymentMethod || 'PENDING',
        notes,
        items: { create: orderItems },
      },
      include: { items: { include: { product: true } } },
    });

    // Clear cart
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// GET /api/orders - buyer's own orders
ordersRouter.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id
ordersRouter.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        id: req.params.id,
        ...(req.user?.role !== 'ADMIN' && { userId: req.user!.id }),
      },
      include: { items: { include: { product: true } } },
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// PATCH /api/orders/:id/status - admin only
ordersRouter.patch('/:id/status', authenticate, requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const { status, paymentStatus, adminNotes, mpesaRef, bankRef, bitcoinTxHash } = req.body;
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status, paymentStatus, adminNotes, mpesaRef, bankRef, bitcoinTxHash },
    });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order' });
  }
});
