import { NextRequest, NextResponse } from "next/server";
import { getCartDetail } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, orderingGate } from "@/lib/settings";
import { getOrderCapacity } from "@/lib/order-limits";
import { getShippingOptions } from "@/lib/shipping";
import { getAvailablePaymentMethods, type PaymentContext } from "@/lib/payments";
import { buildQuote } from "@/lib/checkout";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { division, district, shippingRateId, paymentMethodCode, couponCode } = body || {};

  const [{ lines, subtotal }, user, settings, capacity] = await Promise.all([
    getCartDetail(),
    getCurrentUser(),
    getSettings(),
    getOrderCapacity(),
  ]);

  const gate = orderingGate(settings);
  const validLines = lines.filter((l) => l.inStock);

  // Build a preliminary quote (subtotal after discount) for payment context
  const preQuote = await buildQuote(lines, { division, district, shippingRateId, couponCode }, user?.id);
  const subtotalAfterDiscount = Math.max(0, preQuote.subtotal - preQuote.discountTotal);

  const paymentCtx: PaymentContext = {
    subtotalAfterDiscount,
    division: division || "",
    productIds: validLines.map((l) => l.productId),
    categoryIds: validLines.map((l) => l.categoryId).filter((c): c is string => !!c),
    customerType: "regular",
    anyProductOnlineOnly: validLines.some((l) => l.onlinePaymentOnly),
  };

  const [shippingOptions, paymentMethods] = await Promise.all([
    division
      ? getShippingOptions(division, district, {
          expressEnabled: settings.expressEnabled,
          deliveryEnabled: settings.deliveryEnabled,
        })
      : Promise.resolve([]),
    getAvailablePaymentMethods(paymentCtx),
  ]);

  // Final quote with chosen payment method (recompute fees/shipping)
  const quote = await buildQuote(
    lines,
    { division, district, shippingRateId, paymentMethodCode, couponCode },
    user?.id
  );

  return NextResponse.json({
    ...quote,
    subtotalItems: subtotal,
    shippingOptions,
    paymentMethods,
    capacity: { open: capacity.open && gate.open, reason: capacity.reason || gate.reason },
    guestCheckout: settings.guestCheckout,
    loggedIn: !!user,
  });
}
