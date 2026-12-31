import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

// Transaction-safe stock decrement. Uses a conditional update (stock >= qty)
// so two concurrent orders cannot both take the last unit (prevents overselling).
// Returns true on success, false if insufficient stock.
export async function decrementStock(
  tx: Tx,
  variantId: string,
  quantity: number,
  reference: string,
  createdBy?: string
): Promise<boolean> {
  // Conditional update: only succeeds if enough stock remains.
  const res = await tx.productVariant.updateMany({
    where: { id: variantId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  if (res.count === 0) return false;

  await tx.inventoryMovement.create({
    data: {
      variantId,
      delta: -quantity,
      reason: "sale",
      reference,
      createdBy: createdBy ?? "system",
    },
  });
  return true;
}

// Restore stock (order cancelled / returned / failed).
export async function restoreStock(
  tx: Tx,
  variantId: string,
  quantity: number,
  reason: "cancellation" | "return" | "correction",
  reference: string,
  createdBy?: string
): Promise<void> {
  await tx.productVariant.update({
    where: { id: variantId },
    data: { stock: { increment: quantity } },
  });
  await tx.inventoryMovement.create({
    data: {
      variantId,
      delta: quantity,
      reason,
      reference,
      createdBy: createdBy ?? "system",
    },
  });
}

// Manual stock adjustment (admin sets an absolute value or applies a delta).
export async function adjustStock(
  tx: Tx,
  variantId: string,
  newStock: number,
  note: string,
  createdBy?: string
): Promise<void> {
  const variant = await tx.productVariant.findUnique({ where: { id: variantId } });
  if (!variant) throw new Error("Variant not found");
  const delta = newStock - variant.stock;
  await tx.productVariant.update({ where: { id: variantId }, data: { stock: newStock } });
  await tx.inventoryMovement.create({
    data: {
      variantId,
      delta,
      reason: "adjustment",
      note,
      createdBy: createdBy ?? "system",
    },
  });
}
