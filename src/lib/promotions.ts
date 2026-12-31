import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";
import { parseJsonArray } from "./utils";

type Db = PrismaClient | Prisma.TransactionClient;

export type PricedLine = {
  productId: string;
  categoryId: string | null;
  brandId: string | null;
  unitPrice: number;
  quantity: number;
};

export type PromoResult = {
  ok: boolean;
  discount: number;
  freeShipping: boolean;
  promotionId?: string;
  code?: string;
  message?: string;
};

function isActiveNow(p: { isActive: boolean; startsAt: Date | null; endsAt: Date | null }): boolean {
  if (!p.isActive) return false;
  const now = new Date();
  if (p.startsAt && now < p.startsAt) return false;
  if (p.endsAt && now > p.endsAt) return false;
  return true;
}

// Subtotal of lines that a scoped promotion applies to.
function scopedSubtotal(promo: { scope: string; scopeIds: string | null }, lines: PricedLine[]): number {
  const ids = parseJsonArray(promo.scopeIds);
  return lines.reduce((sum, l) => {
    let applies = false;
    if (promo.scope === "ALL") applies = true;
    else if (promo.scope === "PRODUCT") applies = ids.includes(l.productId);
    else if (promo.scope === "CATEGORY") applies = !!l.categoryId && ids.includes(l.categoryId);
    else if (promo.scope === "BRAND") applies = !!l.brandId && ids.includes(l.brandId);
    return applies ? sum + l.unitPrice * l.quantity : sum;
  }, 0);
}

function computeDiscount(
  promo: {
    type: string;
    value: number;
    scope: string;
    scopeIds: string | null;
    maxDiscount: number | null;
    buyQty: number | null;
    getQty: number | null;
  },
  lines: PricedLine[],
  subtotal: number
): { discount: number; freeShipping: boolean } {
  if (promo.type === "FREE_SHIPPING") return { discount: 0, freeShipping: true };

  const base = scopedSubtotal(promo, lines);
  let discount = 0;

  if (promo.type === "PERCENT") {
    discount = (base * promo.value) / 100;
  } else if (promo.type === "FIXED") {
    discount = Math.min(promo.value, base);
  } else if (promo.type === "BUY_X_GET_Y") {
    const buy = promo.buyQty ?? 1;
    const get = promo.getQty ?? 1;
    // Gather applicable units (sorted cheapest-first: cheapest are free)
    const units: number[] = [];
    for (const l of lines) {
      const applies =
        promo.scope === "ALL" ||
        (promo.scope === "PRODUCT" && parseJsonArray(promo.scopeIds).includes(l.productId)) ||
        (promo.scope === "CATEGORY" && !!l.categoryId && parseJsonArray(promo.scopeIds).includes(l.categoryId)) ||
        (promo.scope === "BRAND" && !!l.brandId && parseJsonArray(promo.scopeIds).includes(l.brandId));
      if (applies) for (let i = 0; i < l.quantity; i++) units.push(l.unitPrice);
    }
    units.sort((a, b) => a - b);
    const groupSize = buy + get;
    const freeCount = Math.floor(units.length / groupSize) * get;
    for (let i = 0; i < freeCount; i++) discount += units[i];
  }

  if (promo.maxDiscount != null) discount = Math.min(discount, promo.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { discount: Math.max(0, Math.round(discount)), freeShipping: false };
}

// Validate & apply a coupon code.
export async function applyCoupon(
  db: Db,
  code: string,
  lines: PricedLine[],
  subtotal: number,
  userId?: string | null
): Promise<PromoResult> {
  const promo = await db.promotion.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!promo) return { ok: false, discount: 0, freeShipping: false, message: "Invalid coupon code." };
  if (!isActiveNow(promo)) return { ok: false, discount: 0, freeShipping: false, message: "This coupon is not active." };
  if (promo.minOrder != null && subtotal < promo.minOrder)
    return { ok: false, discount: 0, freeShipping: false, message: `Minimum order of ${promo.minOrder} required.` };
  if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit)
    return { ok: false, discount: 0, freeShipping: false, message: "This coupon has reached its usage limit." };

  if (promo.perCustomerLimit != null && userId) {
    const used = await db.promotionUsage.count({ where: { promotionId: promo.id, userId } });
    if (used >= promo.perCustomerLimit)
      return { ok: false, discount: 0, freeShipping: false, message: "You've already used this coupon." };
  }

  const { discount, freeShipping } = computeDiscount(promo, lines, subtotal);
  if (discount <= 0 && !freeShipping)
    return { ok: false, discount: 0, freeShipping: false, message: "This coupon doesn't apply to your items." };

  return { ok: true, discount, freeShipping, promotionId: promo.id, code: promo.code! };
}

// Best automatic (no-code) promotion currently applicable.
export async function bestAutomaticPromotion(
  db: Db,
  lines: PricedLine[],
  subtotal: number
): Promise<PromoResult> {
  const promos = await db.promotion.findMany({ where: { isAutomatic: true, isActive: true } });
  let best: PromoResult = { ok: false, discount: 0, freeShipping: false };
  for (const promo of promos) {
    if (!isActiveNow(promo)) continue;
    if (promo.minOrder != null && subtotal < promo.minOrder) continue;
    if (promo.usageLimit != null && promo.usedCount >= promo.usageLimit) continue;
    const { discount, freeShipping } = computeDiscount(promo, lines, subtotal);
    if (discount > best.discount || (freeShipping && !best.freeShipping)) {
      best = { ok: true, discount, freeShipping, promotionId: promo.id };
    }
  }
  return best;
}
