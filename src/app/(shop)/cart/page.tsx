"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Lock } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { lines, subtotal, itemCount, update, remove } = useCart();

  if (itemCount === 0) {
    return (
      <div className="container-wide flex flex-col items-center justify-center py-28 text-center">
        <ShoppingBag className="h-12 w-12 text-ink/30" />
        <h1 className="mt-5 font-display text-2xl">Your bag is empty</h1>
        <p className="mt-2 text-ink-muted">Discover something you’ll love to wear.</p>
        <Link href="/new" className="btn-primary mt-6">
          Shop new arrivals
        </Link>
      </div>
    );
  }

  return (
    <div className="container-wide py-10">
      <h1 className="mb-8 font-display text-3xl font-semibold">Shopping bag</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="divide-y divide-ink/10">
          {lines.map((line) => (
            <div key={line.itemId} className="flex gap-4 py-5">
              <Link href={`/product/${line.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-paper-warm">
                {line.image && <Image src={line.image} alt={line.name} fill className="object-cover" sizes="96px" />}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link href={`/product/${line.slug}`} className="font-medium">{line.name}</Link>
                    <p className="mt-0.5 text-sm text-ink-muted">{line.colorName} · Size {line.sizeLabel}</p>
                    {!line.inStock && <p className="mt-1 text-sm text-sale">Out of stock — please remove</p>}
                  </div>
                  <button onClick={() => remove(line.itemId)} aria-label="Remove" className="h-fit text-ink-muted hover:text-sale">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-ink/15">
                    <button onClick={() => update(line.itemId, Math.max(1, line.quantity - 1))} className="grid h-9 w-9 place-items-center hover:text-cognac-600" aria-label="Decrease">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm">{line.quantity}</span>
                    <button
                      onClick={() => update(line.itemId, Math.min(line.available, line.quantity + 1))}
                      disabled={line.quantity >= line.available}
                      className="grid h-9 w-9 place-items-center hover:text-cognac-600 disabled:opacity-30"
                      aria-label="Increase"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="font-semibold">{formatPrice(line.lineTotal)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="font-display text-lg">Order summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">Subtotal ({itemCount} items)</span>
                <span className="font-medium">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Shipping</span>
                <span className="text-ink-muted">Calculated at checkout</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-ink/10 pt-4">
              <span className="font-medium">Estimated total</span>
              <span className="text-xl font-semibold">{formatPrice(subtotal)}</span>
            </div>
            <Link href="/checkout" className="btn-primary mt-6 w-full">
              Checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-muted">
              <Lock className="h-3.5 w-3.5" /> Secure checkout
            </p>
          </div>
          <Link href="/new" className="mt-4 block text-center text-sm text-cognac-600 hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
