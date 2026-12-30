import crypto from 'crypto';
import { Router, Response, NextFunction } from 'express';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { prisma } from '../db/client';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { HttpError } from '../lib/http';
import { returnStock, takeStock } from '../lib/stock';

export const ordersRouter = Router();
ordersRouter.use(authenticate);

const withItems = { items: { include: { product: true } } };
const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const oneOf = <T extends string>(values: Record<string, T>, v: unknown): v is T =>
  typeof v === 'string' && Object.values(values).includes(v as T);

function generateOrderNumber(): string {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `WS-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// POST /api/orders - checkout
ordersRouter.post('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const buyerPhone = text(req.body.buyerPhone, 30);
    if (!buyerPhone) return res.status(400).json({ error: 'Add a phone number so we can reach you about the order' });
    const paymentMethod = oneOf(PaymentMethod, req.body.paymentMethod) ? req.body.paymentMethod : PaymentMethod.PENDING;

    // Everything below succeeds together or not at all.
    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findFirst({
        where: { userId },
        include: { items: { include: { product: true } } },
      });
      if (!cart || cart.items.length === 0) throw new HttpError(400, 'Cart is empty');

      // Empty the cart first. If checkout was pressed twice, the second one finds nothing to buy.
      const { count } = await tx.cartItem.deleteMany({ where: { id: { in: cart.items.map((i) => i.id) } } });
      if (count !== cart.items.length) throw new HttpError(409, 'This order is already being placed.');

      const orderNumber = generateOrderNumber();
      await takeStock(tx, cart.items, `Order ${orderNumber}`);

      let subtotal = 0;
      const items = cart.items.map(({ product, productId, quantity }) => {
        const unitPrice = Number(quantity >= product.bulkMinQty ? product.priceBulk : product.priceUnit);
        const totalPrice = unitPrice * quantity;
        subtotal += totalPrice;
        return { productId, quantity, unitPrice, totalPrice };
      });

      return tx.order.create({
        data: {
          orderNumber,
          userId,
          buyerName: text(req.body.buyerName) || req.user!.email,
          buyerEmail: text(req.body.buyerEmail) || req.user!.email,
          buyerPhone,
          buyerCompany: text(req.body.buyerCompany) || null,
          subtotal,
          total: subtotal,
          paymentMethod,
          notes: text(req.body.notes, 2000) || null,
          items: { create: items },
        },
        include: withItems,
      });
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders - buyer's own orders
ordersRouter.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: withItems,
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders.map(({ adminNotes: _private, ...order }) => order));
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id
ordersRouter.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const isAdmin = req.user!.role === 'ADMIN';
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, ...(!isAdmin && { userId: req.user!.id }) },
      include: withItems,
    });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (isAdmin) return res.json(order);
    const { adminNotes: _private, ...visible } = order;
    res.json(visible);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/status - admin only
ordersRouter.patch('/:id/status', requireAdmin, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, paymentStatus } = req.body;
    if (status !== undefined && !oneOf(OrderStatus, status)) return res.status(400).json({ error: 'Unknown order status' });
    if (paymentStatus !== undefined && !oneOf(PaymentStatus, paymentStatus)) {
      return res.status(400).json({ error: 'Unknown payment status' });
    }
    const note = (key: string, max?: number) => (req.body[key] === undefined ? undefined : text(req.body[key], max) || null);

    const order = await prisma.$transaction(async (tx) => {
      // Lock the order so two admins cannot return the same stock twice.
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${req.params.id} FOR UPDATE`;
      const current = await tx.order.findUnique({ where: { id: req.params.id }, include: { items: true } });
      if (!current) throw new HttpError(404, 'Order not found');

      if (status && status !== current.status) {
        const adminId = req.user!.id;
        if (status === 'CANCELLED') await returnStock(tx, current.items, `Order ${current.orderNumber} cancelled`, adminId);
        if (current.status === 'CANCELLED') await takeStock(tx, current.items, `Order ${current.orderNumber} reopened`, adminId);
      }

      return tx.order.update({
        where: { id: current.id },
        data: {
          status,
          paymentStatus,
          adminNotes: note('adminNotes', 2000),
          mpesaRef: note('mpesaRef'),
          bankRef: note('bankRef'),
          bitcoinTxHash: note('bitcoinTxHash'),
        },
        include: withItems,
      });
    });
    res.json(order);
  } catch (err) {
    next(err);
  }
});
