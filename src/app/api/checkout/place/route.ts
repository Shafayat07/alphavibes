import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCartDetail } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { placeOrder, type CheckoutInput } from "@/lib/checkout";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(6).max(20),
  customerEmail: z.string().email().optional().or(z.literal("")),
  division: z.string().min(1),
  district: z.string().min(1),
  area: z.string().min(1).max(120),
  address: z.string().min(4).max(400),
  deliveryNotes: z.string().max(500).optional(),
  shippingRateId: z.string().min(1),
  paymentMethodCode: z.string().min(1),
  couponCode: z.string().optional(),
  idempotencyKey: z.string().min(8).max(80),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, errors: ["সব প্রয়োজনীয় তথ্য পূরণ করুন।"] }, { status: 400 });
  }

  // Idempotency guard first: a retried/duplicate submission returns the original order.
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey: parsed.data.idempotencyKey },
    select: { id: true, orderNumber: true },
  });
  if (existing) {
    return NextResponse.json({ ok: true, orderId: existing.id, orderNumber: existing.orderNumber });
  }

  const { cart, lines } = await getCartDetail();
  const user = await getCurrentUser();

  if (!cart || lines.filter((l) => l.inStock).length === 0) {
    return NextResponse.json({ ok: false, errors: ["আপনার কার্ট খালি।"] }, { status: 400 });
  }

  const input: CheckoutInput = {
    ...parsed.data,
    customerEmail: parsed.data.customerEmail || undefined,
  };

  const result = await placeOrder(cart.id, lines, input, user?.id);

  if (result.ok) {
    await logAudit({
      userId: user?.id,
      action: "order.create",
      entity: "Order",
      entityId: result.orderId,
      summary: `Order ${result.orderNumber} placed (${input.paymentMethodCode})`,
    });
    return NextResponse.json(result);
  }
  return NextResponse.json(result, { status: result.capacityClosed ? 409 : 400 });
}
