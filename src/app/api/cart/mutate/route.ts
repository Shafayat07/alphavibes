import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOrCreateCart, getCartDetail } from "@/lib/cart";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["add", "update", "remove", "coupon", "clear"]),
  variantId: z.string().optional(),
  itemId: z.string().optional(),
  quantity: z.number().int().min(0).max(99).optional(),
  code: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  const { action, variantId, itemId, quantity, code } = parsed.data;
  const cart = await getOrCreateCart();
  const settings = await getSettings();

  try {
    if (action === "add" && variantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: variantId },
        include: { product: true },
      });
      if (!variant || !variant.isActive || !variant.product.isPublished) {
        return NextResponse.json({ ok: false, error: "Product unavailable" }, { status: 400 });
      }
      if (variant.stock <= 0) {
        return NextResponse.json({ ok: false, error: "This size is out of stock" }, { status: 400 });
      }
      const qty = quantity ?? 1;
      const existing = await prisma.cartItem.findUnique({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
      });
      const targetQty = (existing?.quantity ?? 0) + qty;

      // clamp to stock and per-variant/order limits
      const perVariantLimit = variant.maxPerOrder ?? variant.product.maxPerOrder ?? settings.maxQtyPerVariant ?? undefined;
      let allowed = Math.min(targetQty, variant.stock);
      if (perVariantLimit != null) allowed = Math.min(allowed, perVariantLimit);
      if (settings.maxQtyPerProduct != null) allowed = Math.min(allowed, settings.maxQtyPerProduct);

      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        update: { quantity: allowed },
        create: { cartId: cart.id, variantId, quantity: allowed },
      });
    }

    if (action === "update" && itemId && quantity != null) {
      if (quantity === 0) {
        await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
      } else {
        const item = await prisma.cartItem.findFirst({
          where: { id: itemId, cartId: cart.id },
          include: { variant: { include: { product: true } } },
        });
        if (item) {
          const v = item.variant;
          const perVariantLimit = v.maxPerOrder ?? v.product.maxPerOrder ?? settings.maxQtyPerVariant ?? undefined;
          let allowed = Math.min(quantity, v.stock);
          if (perVariantLimit != null) allowed = Math.min(allowed, perVariantLimit);
          await prisma.cartItem.update({ where: { id: itemId }, data: { quantity: Math.max(1, allowed) } });
        }
      }
    }

    if (action === "remove" && itemId) {
      await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    }

    if (action === "clear") {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    }

    if (action === "coupon") {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code?.trim().toUpperCase() || null } });
    }

    const detail = await getCartDetail();
    return NextResponse.json({
      ok: true,
      lines: detail.lines,
      subtotal: detail.subtotal,
      itemCount: detail.itemCount,
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: "Something went wrong" }, { status: 500 });
  }
}
