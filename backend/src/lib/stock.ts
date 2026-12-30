import type { Prisma } from '@prisma/client';
import { HttpError } from './http';

interface StockLine {
  productId: string;
  quantity: number;
}

async function audit(
  tx: Prisma.TransactionClient,
  productId: string,
  previousQty: number,
  newQty: number,
  reason: string,
  adminId?: string
) {
  await tx.stockAudit.create({ data: { productId, previousQty, newQty, reason, adminId } });
}

/**
 * Takes stock for an order. The database only lowers the count when there is
 * enough left, so two people buying the last units cannot both succeed.
 */
export async function takeStock(tx: Prisma.TransactionClient, lines: StockLine[], reason: string, adminId?: string) {
  // Always lock products in the same order so two checkouts cannot block each other.
  for (const line of [...lines].sort((a, b) => a.productId.localeCompare(b.productId))) {
    const { count } = await tx.product.updateMany({
      where: { id: line.productId, isActive: true, stockQty: { gte: line.quantity } },
      data: { stockQty: { decrement: line.quantity } },
    });
    const product = await tx.product.findUnique({ where: { id: line.productId } });
    if (count === 0) {
      if (!product || !product.isActive) throw new HttpError(409, 'One of the products is no longer for sale.');
      throw new HttpError(409, `Only ${product.stockQty} units of ${product.name} are left. Lower the quantity and try again.`);
    }
    await audit(tx, line.productId, product!.stockQty + line.quantity, product!.stockQty, reason, adminId);
  }
}

/** Puts an order's units back, for example when the order is cancelled. */
export async function returnStock(tx: Prisma.TransactionClient, lines: StockLine[], reason: string, adminId?: string) {
  for (const line of [...lines].sort((a, b) => a.productId.localeCompare(b.productId))) {
    const product = await tx.product.update({
      where: { id: line.productId },
      data: { stockQty: { increment: line.quantity } },
    });
    await audit(tx, line.productId, product.stockQty - line.quantity, product.stockQty, reason, adminId);
  }
}
