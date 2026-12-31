import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";
import { parseJsonArray } from "./utils";
import { getSettings } from "./settings";

type Db = PrismaClient | Prisma.TransactionClient;

export type PaymentContext = {
  subtotalAfterDiscount: number; // used for min/max checks (goods total)
  division: string;
  productIds: string[];
  categoryIds: string[];
  customerType: string;
  anyProductOnlineOnly: boolean; // if any item forbids COD
};

export type AvailablePaymentMethod = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  isCOD: boolean;
  fee: number; // computed fee for this order
  discount: number; // computed discount for this order
  prepayPct: number;
  instructions: string | null;
};

// Compute the fee/discount a method applies to a given goods total.
function methodFee(m: { extraFee: number; extraFeePct: number }, amount: number): number {
  return Math.round(m.extraFee + (amount * m.extraFeePct) / 100);
}
function methodDiscount(m: { discount: number; discountPct: number }, amount: number): number {
  return Math.round(m.discount + (amount * m.discountPct) / 100);
}

// Returns only methods that satisfy every rule for the current order context.
export async function getAvailablePaymentMethods(
  ctx: PaymentContext,
  db: Db = prisma
): Promise<AvailablePaymentMethod[]> {
  const settings = await getSettings();
  const methods = await db.paymentMethod.findMany({
    where: { isEnabled: true },
    orderBy: { sortOrder: "asc" },
  });

  const result: AvailablePaymentMethod[] = [];
  for (const m of methods) {
    // Global master switches
    if (m.isCOD && !settings.codEnabled) continue;
    if (!m.isCOD && !settings.onlinePaymentEnabled) continue;

    // Product-level online-only rule blocks COD
    if (m.isCOD && ctx.anyProductOnlineOnly) continue;

    // Amount bounds
    if (m.minOrder != null && ctx.subtotalAfterDiscount < m.minOrder) continue;
    if (m.maxOrder != null && ctx.subtotalAfterDiscount > m.maxOrder) continue;

    // Location rule
    const divisions = parseJsonArray(m.allowedDivisions);
    if (divisions.length && !divisions.includes(ctx.division)) continue;

    // Product rule
    const allowedProducts = parseJsonArray(m.allowedProducts);
    if (allowedProducts.length && !ctx.productIds.every((p) => allowedProducts.includes(p)))
      continue;

    // Category rule
    const allowedCategories = parseJsonArray(m.allowedCategories);
    if (
      allowedCategories.length &&
      !ctx.categoryIds.every((c) => allowedCategories.includes(c))
    )
      continue;

    // Customer-type rule
    const allowedTypes = parseJsonArray(m.allowedCustomerTypes);
    if (allowedTypes.length && !allowedTypes.includes(ctx.customerType)) continue;

    result.push({
      id: m.id,
      code: m.code,
      name: m.name,
      description: m.description,
      logoUrl: m.logoUrl,
      isCOD: m.isCOD,
      fee: methodFee(m, ctx.subtotalAfterDiscount),
      discount: methodDiscount(m, ctx.subtotalAfterDiscount),
      prepayPct: m.prepayPct,
      instructions: m.instructions,
    });
  }
  return result;
}

// Validate a chosen method code against context; returns the priced method or null.
export async function validatePaymentMethod(
  code: string,
  ctx: PaymentContext,
  db: Db = prisma
): Promise<AvailablePaymentMethod | null> {
  const available = await getAvailablePaymentMethods(ctx, db);
  return available.find((m) => m.code === code) ?? null;
}
