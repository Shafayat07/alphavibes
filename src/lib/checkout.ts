import "server-only";
import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { getOrderCapacity, customerDailyProductQty } from "./order-limits";
import { resolveZone, computeShippingFee } from "./shipping";
import { applyCoupon, bestAutomaticPromotion, type PricedLine } from "./promotions";
import { validatePaymentMethod, type PaymentContext } from "./payments";
import { decrementStock } from "./inventory";
import { effectivePrice, makeOrderNumber, storeDateString } from "./utils";
import type { CartLine } from "./cart";

export type CheckoutInput = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  division: string;
  district: string;
  area: string;
  address: string;
  deliveryNotes?: string;
  shippingRateId: string;
  paymentMethodCode: string;
  couponCode?: string;
  idempotencyKey?: string;
};

export type QuoteLine = {
  variantId: string;
  productId: string;
  name: string;
  colorName: string;
  sizeLabel: string;
  sku: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  lineTotal: number;
};

export type CheckoutQuote = {
  ok: boolean;
  errors: string[];
  lines: QuoteLine[];
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  paymentFee: number;
  paymentDiscount: number;
  total: number;
  prepaidAmount: number;
  couponCode?: string;
  promotionId?: string;
  paymentMethodName?: string;
  freeShipping: boolean;
};

// Build a fully-validated quote from the current cart + checkout input.
// This is the single source of truth for pricing and eligibility — used to
// render the checkout AND re-validated at order placement.
export async function buildQuote(
  cartLines: CartLine[],
  input: Partial<CheckoutInput>,
  userId?: string | null
): Promise<CheckoutQuote> {
  const errors: string[] = [];
  const settings = await getSettings();

  const validLines = cartLines.filter((l) => l.inStock && l.quantity > 0);
  const quoteLines: QuoteLine[] = validLines.map((l) => ({
    variantId: l.variantId,
    productId: l.productId,
    name: l.name,
    colorName: l.colorName,
    sizeLabel: l.sizeLabel,
    sku: "",
    unitPrice: l.unitPrice,
    originalPrice: l.originalPrice,
    quantity: Math.min(l.quantity, l.available),
    lineTotal: l.unitPrice * Math.min(l.quantity, l.available),
  }));

  const subtotal = quoteLines.reduce((s, l) => s + l.lineTotal, 0);

  if (validLines.length === 0) errors.push("আপনার কার্ট খালি অথবা সব পণ্য স্টকে নেই।");

  // Per-order quantity/product limits (from settings + product/variant overrides)
  const totalQty = validLines.reduce((s, l) => s + Math.min(l.quantity, l.available), 0);
  if (settings.maxQtyPerOrder != null && totalQty > settings.maxQtyPerOrder)
    errors.push(`প্রতি অর্ডারে সর্বোচ্চ ${settings.maxQtyPerOrder} টি পণ্য নেওয়া যাবে।`);
  if (settings.maxProductsPerOrder != null && validLines.length > settings.maxProductsPerOrder)
    errors.push(`প্রতি অর্ডারে সর্বোচ্চ ${settings.maxProductsPerOrder} ধরনের পণ্য নেওয়া যাবে।`);

  for (const l of validLines) {
    const qty = Math.min(l.quantity, l.available);
    const perVariant = l.maxPerOrder;
    if (settings.maxQtyPerVariant != null && qty > settings.maxQtyPerVariant)
      errors.push(`${l.name} (${l.colorName}/${l.sizeLabel}) প্রতি অর্ডারে সর্বোচ্চ ${settings.maxQtyPerVariant} টি।`);
    if (perVariant != null && qty > perVariant)
      errors.push(`${l.name} (${l.colorName}/${l.sizeLabel}) প্রতি অর্ডারে সর্বোচ্চ ${perVariant} টি।`);
    if (settings.maxQtyPerProduct != null && qty > settings.maxQtyPerProduct)
      errors.push(`${l.name} প্রতি অর্ডারে সর্বোচ্চ ${settings.maxQtyPerProduct} টি।`);
  }

  // Order value bounds
  if (settings.minOrderValue != null && subtotal < settings.minOrderValue)
    errors.push(`সর্বনিম্ন অর্ডার মূল্য ৳${settings.minOrderValue}।`);
  if (settings.maxOrderValue != null && subtotal > settings.maxOrderValue)
    errors.push(`সর্বোচ্চ অর্ডার মূল্য ৳${settings.maxOrderValue}।`);

  // Promotions: coupon (explicit) else best automatic
  const pricedForPromo: PricedLine[] = validLines.map((l) => ({
    productId: l.productId,
    categoryId: l.categoryId,
    brandId: l.brandId,
    unitPrice: l.unitPrice,
    quantity: Math.min(l.quantity, l.available),
  }));

  let discountTotal = 0;
  let couponCode: string | undefined;
  let promotionId: string | undefined;
  let freeShipping = false;

  if (input.couponCode && input.couponCode.trim()) {
    const res = await applyCoupon(prisma, input.couponCode, pricedForPromo, subtotal, userId);
    if (!res.ok) errors.push(res.message || "কুপন প্রয়োগ করা যায়নি।");
    else {
      discountTotal = res.discount;
      couponCode = res.code;
      promotionId = res.promotionId;
      freeShipping = res.freeShipping;
    }
  } else {
    const auto = await bestAutomaticPromotion(prisma, pricedForPromo, subtotal);
    if (auto.ok) {
      discountTotal = auto.discount;
      promotionId = auto.promotionId;
      freeShipping = auto.freeShipping;
    }
  }

  const subtotalAfterDiscount = Math.max(0, subtotal - discountTotal);

  // Shipping
  let shippingFee = 0;
  let chosenRate: { fee: number; codFee: number; freeThreshold: number | null } | null = null;
  let isCOD = false;

  // Determine payment method first (COD affects shipping COD fee)
  const paymentCtx: PaymentContext = {
    subtotalAfterDiscount,
    division: input.division || "",
    productIds: validLines.map((l) => l.productId),
    categoryIds: validLines.map((l) => l.categoryId).filter((c): c is string => !!c),
    customerType: "regular",
    anyProductOnlineOnly: validLines.some((l) => l.onlinePaymentOnly),
  };

  let paymentFee = 0;
  let paymentDiscount = 0;
  let prepaidAmount = 0;
  let paymentMethodName: string | undefined;

  if (input.paymentMethodCode) {
    const method = await validatePaymentMethod(input.paymentMethodCode, paymentCtx);
    if (!method) errors.push("নির্বাচিত পেমেন্ট পদ্ধতি এই অর্ডারের জন্য উপলব্ধ নয়।");
    else {
      isCOD = method.isCOD;
      paymentFee = method.fee;
      paymentDiscount = method.discount;
      paymentMethodName = method.name;
    }
  }

  if (settings.deliveryEnabled && input.division) {
    const zone = await resolveZone(prisma, input.division, input.district);
    const rate = zone?.rates.find((r) => r.id === input.shippingRateId) || zone?.rates[0];
    if (rate) {
      chosenRate = { fee: rate.fee, codFee: rate.codFee, freeThreshold: rate.freeThreshold };
      shippingFee = freeShipping
        ? (isCOD ? rate.codFee : 0)
        : computeShippingFee(chosenRate, subtotalAfterDiscount, isCOD, settings.freeShippingThreshold);
    } else if (input.division) {
      errors.push("আপনার এলাকার জন্য কোনো ডেলিভারি অপশন নেই।");
    }
  }

  const total = Math.max(0, subtotalAfterDiscount + shippingFee + paymentFee - paymentDiscount);

  // Prepayment requirement
  if (input.paymentMethodCode && paymentMethodName) {
    const method = await validatePaymentMethod(input.paymentMethodCode, paymentCtx);
    if (method && method.prepayPct > 0) {
      prepaidAmount = Math.round((total * method.prepayPct) / 100);
    } else if (method && !method.isCOD) {
      prepaidAmount = total; // full online payment
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    lines: quoteLines,
    subtotal,
    discountTotal,
    shippingFee,
    paymentFee,
    paymentDiscount,
    total,
    prepaidAmount,
    couponCode,
    promotionId,
    paymentMethodName,
    freeShipping,
  };
}

export type PlaceOrderResult =
  | { ok: true; orderId: string; orderNumber: string }
  | { ok: false; errors: string[]; capacityClosed?: boolean };

// Place the order. All critical checks are re-run inside the DB transaction,
// stock is decremented atomically (conditional update prevents overselling),
// and duplicate submissions are blocked via idempotencyKey.
export async function placeOrder(
  cartId: string,
  cartLines: CartLine[],
  input: CheckoutInput,
  userId?: string | null
): Promise<PlaceOrderResult> {
  // Idempotency: if this key already created an order, return it.
  if (input.idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) return { ok: true, orderId: existing.id, orderNumber: existing.orderNumber };
  }

  // Store-level capacity gate (open, daily/hourly/pending limits)
  const capacity = await getOrderCapacity();
  if (!capacity.open) return { ok: false, errors: [capacity.reason || "অর্ডার নেওয়া বন্ধ আছে।"], capacityClosed: true };

  // Re-validate the full quote server-side (never trust the client)
  const quote = await buildQuote(cartLines, input, userId);
  if (!quote.ok) return { ok: false, errors: quote.errors };

  const settings = await getSettings();

  // Per-customer daily product limits
  for (const line of cartLines.filter((l) => l.inStock)) {
    const product = await prisma.product.findUnique({
      where: { id: line.productId },
      select: { maxPerCustomerDay: true, name: true },
    });
    if (product?.maxPerCustomerDay != null) {
      const already = await customerDailyProductQty(prisma, line.productId, userId, input.customerPhone);
      const qty = Math.min(line.quantity, line.available);
      if (already + qty > product.maxPerCustomerDay) {
        return {
          ok: false,
          errors: [`Daily limit reached for ${product.name} (max ${product.maxPerCustomerDay} per customer per day).`],
        };
      }
    }
  }

  const orderNumber = makeOrderNumber();

  try {
    const order = await prisma.$transaction(async (tx) => {
      // Re-check capacity inside transaction to reduce race windows
      const cap = await getOrderCapacity(tx);
      if (!cap.open) throw new Error("CAPACITY_CLOSED");

      // Atomically decrement stock for each line
      for (const line of quote.lines) {
        const ok = await decrementStock(tx, line.variantId, line.quantity, orderNumber, userId ?? undefined);
        if (!ok) throw new Error(`OUT_OF_STOCK:${line.name} (${line.colorName}/${line.sizeLabel})`);
      }

      // Fetch SKUs for snapshot
      const variantIds = quote.lines.map((l) => l.variantId);
      const variants = await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, sku: true },
      });
      const skuMap = new Map(variants.map((v) => [v.id, v.sku]));

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: userId ?? null,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail || null,
          division: input.division,
          district: input.district,
          area: input.area,
          address: input.address,
          deliveryNotes: input.deliveryNotes || null,
          status: "PENDING",
          paymentStatus: "PENDING",
          subtotal: quote.subtotal,
          discountTotal: quote.discountTotal,
          shippingFee: quote.shippingFee,
          paymentFee: quote.paymentFee - quote.paymentDiscount,
          total: quote.total,
          couponCode: quote.couponCode || null,
          promotionId: quote.promotionId || null,
          paymentMethodCode: input.paymentMethodCode,
          paymentMethodName: quote.paymentMethodName || input.paymentMethodCode,
          prepaidAmount: quote.prepaidAmount,
          idempotencyKey: input.idempotencyKey || null,
          countsTowardLimit: true,
          placedDate: storeDateString(),
          items: {
            create: quote.lines.map((l) => ({
              productId: l.productId,
              variantId: l.variantId,
              productName: l.name,
              sku: skuMap.get(l.variantId) || "",
              colorName: l.colorName,
              sizeLabel: l.sizeLabel,
              unitPrice: l.unitPrice,
              originalPrice: l.originalPrice,
              quantity: l.quantity,
              lineTotal: l.lineTotal,
            })),
          },
          history: {
            create: { toStatus: "PENDING", type: "status", note: "Order placed", changedBy: "customer" },
          },
          payments: {
            create: {
              amount: quote.total,
              status: "PENDING",
              method: input.paymentMethodCode,
            },
          },
        },
      });

      // Update sold counts
      for (const l of quote.lines) {
        await tx.product.update({
          where: { id: l.productId },
          data: { soldCount: { increment: l.quantity } },
        });
      }

      // Record promotion usage
      if (quote.promotionId) {
        await tx.promotion.update({
          where: { id: quote.promotionId },
          data: { usedCount: { increment: 1 } },
        });
        await tx.promotionUsage.create({
          data: { promotionId: quote.promotionId, userId: userId ?? null, orderId: created.id },
        });
      }

      // Clear the cart
      await tx.cartItem.deleteMany({ where: { cartId } });
      await tx.cart.update({ where: { id: cartId }, data: { couponCode: null } });

      return created;
    });

    return { ok: true, orderId: order.id, orderNumber: order.orderNumber };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Order could not be placed.";
    if (msg === "CAPACITY_CLOSED")
      return { ok: false, errors: ["আজকের অর্ডার নেওয়া বন্ধ হয়ে গেছে। আগামীকাল আবার চেষ্টা করুন।"], capacityClosed: true };
    if (msg.startsWith("OUT_OF_STOCK:"))
      return { ok: false, errors: [`দুঃখিত, ${msg.replace("OUT_OF_STOCK:", "")} এইমাত্র স্টক শেষ হয়ে গেছে।`] };
    return { ok: false, errors: [msg] };
  }
}
