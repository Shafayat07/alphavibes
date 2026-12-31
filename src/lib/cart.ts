import "server-only";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { prisma } from "./prisma";
import { getCurrentUser } from "./auth";
import { GUEST_CART_COOKIE } from "./constants";
import { effectivePrice, discountPercent } from "./utils";

// Resolve (and lazily create) the active cart for the current visitor.
export async function getOrCreateCart() {
  const user = await getCurrentUser();
  const jar = await cookies();

  if (user) {
    let cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: user.id } });

    // Merge any guest cart into the user cart on login.
    const guestToken = jar.get(GUEST_CART_COOKIE)?.value;
    if (guestToken) {
      const guestCart = await prisma.cart.findUnique({
        where: { token: guestToken },
        include: { items: true },
      });
      if (guestCart && guestCart.id !== cart.id) {
        for (const item of guestCart.items) {
          await prisma.cartItem.upsert({
            where: { cartId_variantId: { cartId: cart.id, variantId: item.variantId } },
            update: { quantity: { increment: item.quantity } },
            create: { cartId: cart.id, variantId: item.variantId, quantity: item.quantity },
          });
        }
        await prisma.cart.delete({ where: { id: guestCart.id } });
      }
      jar.delete(GUEST_CART_COOKIE);
    }
    return cart;
  }

  // Guest cart via cookie token
  let token = jar.get(GUEST_CART_COOKIE)?.value;
  if (token) {
    const existing = await prisma.cart.findUnique({ where: { token } });
    if (existing) return existing;
  }
  token = randomUUID();
  const cart = await prisma.cart.create({ data: { token } });
  jar.set(GUEST_CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return cart;
}

// Read-only cart lookup — safe to call during page render (never writes cookies).
// Returns null if the visitor has no cart yet.
export async function getCartReadonly() {
  const user = await getCurrentUser();
  if (user) {
    return prisma.cart.findUnique({ where: { userId: user.id } });
  }
  const jar = await cookies();
  const token = jar.get(GUEST_CART_COOKIE)?.value;
  if (token) return prisma.cart.findUnique({ where: { token } });
  return null;
}

// Merge a guest cart into the freshly-logged-in user's cart. Only call from a
// Route Handler / Server Action (writes cookies).
export async function mergeGuestCartIntoUser(userId: string) {
  const jar = await cookies();
  const guestToken = jar.get(GUEST_CART_COOKIE)?.value;
  if (!guestToken) return;
  const [userCart, guestCart] = await Promise.all([
    prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } }),
    prisma.cart.findUnique({ where: { token: guestToken }, include: { items: true } }),
  ]);
  if (guestCart && guestCart.id !== userCart.id) {
    for (const item of guestCart.items) {
      await prisma.cartItem.upsert({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
        update: { quantity: { increment: item.quantity } },
        create: { cartId: userCart.id, variantId: item.variantId, quantity: item.quantity },
      });
    }
    await prisma.cart.delete({ where: { id: guestCart.id } }).catch(() => {});
  }
  jar.delete(GUEST_CART_COOKIE);
}

export type CartLine = {
  itemId: string;
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  colorName: string;
  sizeLabel: string;
  unitPrice: number;
  originalPrice: number;
  discountPct: number;
  quantity: number;
  available: number;
  inStock: boolean;
  lineTotal: number;
  maxPerOrder: number | null;
  categoryId: string | null;
  brandId: string | null;
  onlinePaymentOnly: boolean;
};

export type CartDetail = {
  cart: { id: string } | null;
  lines: CartLine[];
  subtotal: number;
  itemCount: number;
};

// Full cart with computed line pricing. Clamps quantities to available stock
// and drops items whose variant/product no longer exists or is unpublished.
// Read-only w.r.t. cookies — safe in Server Components.
export async function getCartDetail(): Promise<CartDetail> {
  const cart = await getCartReadonly();
  if (!cart) {
    return { cart: null, lines: [], subtotal: 0, itemCount: 0 };
  }
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    include: {
      variant: {
        include: {
          color: true,
          size: true,
          product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const lines: CartLine[] = [];
  let subtotal = 0;
  let itemCount = 0;

  for (const item of items) {
    const v = item.variant;
    if (!v || !v.isActive || !v.product.isPublished) {
      await prisma.cartItem.delete({ where: { id: item.id } }).catch(() => {});
      continue;
    }
    const unit = effectivePrice(v.product);
    const available = v.stock;
    const qty = Math.min(item.quantity, Math.max(0, available));
    if (qty === 0) {
      // out of stock — keep record but mark unavailable
    } else if (qty !== item.quantity) {
      await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: qty } });
    }
    const lineQty = qty;
    subtotal += unit * lineQty;
    itemCount += lineQty;

    lines.push({
      itemId: item.id,
      variantId: v.id,
      productId: v.productId,
      slug: v.product.slug,
      name: v.product.name,
      image: v.product.images[0]?.url ?? null,
      colorName: v.color.name,
      sizeLabel: v.size.label,
      unitPrice: unit,
      originalPrice: v.product.price,
      discountPct: discountPercent(v.product.price, v.product.salePrice),
      quantity: item.quantity,
      available: v.stock,
      inStock: v.stock > 0,
      lineTotal: unit * lineQty,
      maxPerOrder: v.maxPerOrder ?? v.product.maxPerOrder ?? null,
      categoryId: v.product.categoryId,
      brandId: v.product.brandId,
      onlinePaymentOnly: v.product.onlinePaymentOnly,
    });
  }

  return { cart, lines, subtotal, itemCount };
}
