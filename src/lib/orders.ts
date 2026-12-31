import "server-only";
import { prisma } from "./prisma";
import { restoreStock } from "./inventory";
import { STOCK_RELEASING_STATUSES, type OrderStatus, type PaymentStatus } from "./constants";
import { logAudit } from "./audit";

// Change an order's status. If it moves into a stock-releasing status
// (cancelled/returned/failed) for the first time, restore stock atomically.
export async function updateOrderStatus(
  orderId: string,
  toStatus: OrderStatus,
  changedBy: string,
  note?: string
): Promise<{ ok: boolean; error?: string }> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) return { ok: false, error: "Order not found" };
  if (order.status === toStatus) return { ok: true };

  const wasReleasing = STOCK_RELEASING_STATUSES.includes(order.status as OrderStatus);
  const willRelease = STOCK_RELEASING_STATUSES.includes(toStatus);

  await prisma.$transaction(async (tx) => {
    // Restore stock only on the first transition into a releasing status.
    if (willRelease && !wasReleasing) {
      const reason = toStatus === "RETURNED" ? "return" : "cancellation";
      for (const item of order.items) {
        if (item.variantId) {
          await restoreStock(tx, item.variantId, item.quantity, reason, order.orderNumber, changedBy);
          await tx.product.update({
            where: { id: item.productId! },
            data: { soldCount: { decrement: item.quantity } },
          }).catch(() => {});
        }
      }
    }
    // If moving OUT of a releasing status back into active (rare), re-decrement.
    // (Skipped by default to avoid accidental oversell; admin can adjust stock.)

    await tx.order.update({ where: { id: orderId }, data: { status: toStatus } });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus,
        type: "status",
        note: note || null,
        changedBy,
      },
    });
  });

  await logAudit({
    userId: changedBy,
    action: "order.status.update",
    entity: "Order",
    entityId: orderId,
    summary: `Order ${order.orderNumber}: ${order.status} → ${toStatus}`,
  });

  return { ok: true };
}

export async function updatePaymentStatus(
  orderId: string,
  toStatus: PaymentStatus,
  changedBy: string,
  note?: string
): Promise<{ ok: boolean; error?: string }> {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found" };

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: toStatus } });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.paymentStatus,
        toStatus,
        type: "payment",
        note: note || null,
        changedBy,
      },
    });
    // reflect on latest payment record
    const payment = await tx.payment.findFirst({ where: { orderId }, orderBy: { createdAt: "desc" } });
    if (payment) {
      const map: Record<string, string> = { PAID: "PAID", FAILED: "FAILED", REFUNDED: "REFUNDED" };
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: map[toStatus] || "PENDING" },
      });
    }
  });

  await logAudit({
    userId: changedBy,
    action: "order.payment.update",
    entity: "Order",
    entityId: orderId,
    summary: `Order ${order.orderNumber} payment: ${order.paymentStatus} → ${toStatus}`,
  });

  return { ok: true };
}
